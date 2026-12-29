import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { CircleCheck, ImagePlus, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Service } from './data';
import { MAX_SELFIE_BYTES, MAX_SELFIE_SIDE, TRY_ON_CONSENT, TRY_ON_PATH } from './tryOnCatalog';
import './braidTryOn.css';

const MAX_UPLOAD_SIZE = 15 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const configuredEndpoint = import.meta.env.VITE_PROVADOR_API_URL?.trim();
const API_ENDPOINT = configuredEndpoint || TRY_ON_PATH;
const tryOnEnabled = Boolean(configuredEndpoint) || import.meta.env.MODE === 'provador' || import.meta.env.DEV;
const messages: Readonly<Partial<Record<string, string>>> = {
  quota: 'As simulações gratuitas de hoje acabaram. Tente novamente após a renovação da cota.',
  rate_limit: 'Você fez várias tentativas seguidas. Aguarde um minuto e tente novamente.',
  busy: 'O provador está cheio agora. Tente novamente em instantes.',
  invalid_photo: 'Use uma foto com a cabeça e os ombros no quadro, em formato vertical ou quadrado.',
};

class PreviewError extends Error {}

function useObjectUrl(blob: Blob | undefined) {
  const [preview, setPreview] = useState<{ source: Blob; url: string }>();

  useEffect(() => {
    if (!blob) {
      setPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(blob);
    setPreview({ source: blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  // Não exibir a imagem anterior enquanto o efeito troca ou revoga a URL.
  return preview && preview.source === blob ? preview.url : undefined;
}

async function prepareSelfie(url: string) {
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } catch {
    throw new PreviewError('Não foi possível abrir a foto. Experimente outro arquivo JPG, PNG ou WebP.');
  }

  const { naturalWidth: width, naturalHeight: height } = image;
  if (Math.min(width, height) / Math.max(width, height) < 0.5) {
    throw new PreviewError(messages.invalid_photo);
  }

  const scale = Math.min(1, MAX_SELFIE_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new PreviewError('Este navegador não conseguiu preparar a foto.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const photo = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!photo || photo.size > MAX_SELFIE_BYTES) {
    throw new PreviewError('Não foi possível reduzir a foto. Experimente outro arquivo.');
  }
  return photo;
}

function TryOnContent({ item }: { item: Service }) {
  const [availability, setAvailability] = useState<'checking' | 'available' | 'unavailable'>('checking');
  const [selfie, setSelfie] = useState<File>();
  const [consented, setConsented] = useState(false);
  const [result, setResult] = useState<Blob>();
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const selfieUrl = useObjectUrl(selfie);
  const resultUrl = useObjectUrl(result);

  useEffect(() => () => pending.current?.abort(), []);

  useEffect(() => {
    if (resultUrl) statusRef.current?.scrollIntoView({ block: 'nearest' });
  }, [resultUrl]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setAvailability('unavailable');
      controller.abort();
    }, 4_000);

    void (async () => {
      // O StrictMode pode cancelar a montagem antes do primeiro acesso ao Worker.
      await Promise.resolve();
      if (controller.signal.aborted) return;
      try {
        const response = await fetch(API_ENDPOINT, { signal: controller.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
        const status = response.ok ? await response.json() : null;
        if (!controller.signal.aborted) {
          setAvailability(status?.service === 'baxter-braids-provador' && status.available === true ? 'available' : 'unavailable');
        }
      } catch {
        if (!controller.signal.aborted) setAvailability('unavailable');
      } finally {
        window.clearTimeout(timer);
      }
    })();

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  function removePhoto() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setConsented(false);
    setSelfie(undefined);
    setResult(undefined);
    setShowOriginal(false);
    setError('');
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    removePhoto();
    if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_UPLOAD_SIZE) {
      setError('Escolha uma foto JPG, PNG ou WebP de até 15 MB.');
      return;
    }
    setSelfie(file);
  }

  async function generate() {
    if (!consented || availability !== 'available' || !selfieUrl || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');

    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 45_000);

    try {
      const photo = await prepareSelfie(selfieUrl);
      controller.signal.throwIfAborted();
      const endpoint = new URL(API_ENDPOINT, window.location.origin);
      endpoint.searchParams.set('style', item.id);
      endpoint.searchParams.set('consent', TRY_ON_CONSENT);
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        cache: 'no-store',
        headers: { 'Content-Type': 'image/jpeg' },
        body: photo,
        signal: controller.signal,
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const message = typeof data?.error === 'string' && Object.hasOwn(messages, data.error)
          ? messages[data.error]
          : undefined;
        throw new PreviewError(message ?? 'Não foi possível gerar a simulação agora. Tente novamente em instantes.');
      }
      if (!IMAGE_TYPES.includes(response.headers.get('Content-Type') ?? '')) {
        throw new PreviewError('O provador está indisponível agora.');
      }
      const image = await response.blob();
      controller.signal.throwIfAborted();
      setResult(image);
      setShowOriginal(false);
    } catch (problem) {
      if (pending.current !== controller) return;
      if (timedOut) {
        setError('A simulação demorou mais do que o esperado. Tente novamente em instantes.');
      } else if (!controller.signal.aborted) {
        setError(problem instanceof PreviewError ? problem.message : 'Falha na conexão. Tente novamente.');
      }
    } finally {
      window.clearTimeout(timer);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  const displayingResult = Boolean(resultUrl && !showOriginal);
  const displayUrl = displayingResult ? resultUrl : selfieUrl;

  return (
    <div className="try-on-content">
      <p className="try-on-style">{item.name}</p>
      {availability === 'available' && (
        <>
          <p>Use uma selfie sua, sem outras pessoas, com a cabeça e os ombros no quadro. Se for menor de idade, peça orientação ao seu responsável. A prévia fica neste aparelho.</p>
          <p className="try-on-privacy">Ao gerar, a Cloudflare Workers AI recebe uma cópia reduzida e a referência do estilo. O site não guarda as imagens no banco. <Link to="/privacidade#provador" target="_blank" rel="noreferrer">Como tratamos sua foto</Link></p>
          <label className="button outline try-on-upload" aria-disabled={busy}>
            <ImagePlus size={18} aria-hidden="true" />
            {selfie ? 'Trocar foto' : 'Escolher selfie'}
            <input type="file" accept={IMAGE_TYPES.join(',')} disabled={busy} onChange={choosePhoto} />
          </label>
        </>
      )}
      {availability === 'unavailable' && (
        <p>O provador está indisponível no momento. Tente novamente mais tarde.</p>
      )}
      <div ref={statusRef} className={resultUrl ? 'try-on-status ready' : 'try-on-status'} role="status" aria-atomic="true">
        {resultUrl ? (
          <><CircleCheck size={18} aria-hidden="true" /> Sua simulação está pronta!</>
        ) : busy ? 'Gerando a simulação…' : null}
      </div>
      {displayUrl && (
        <figure className="try-on-preview">
          <img src={displayUrl} alt={displayingResult ? `Simulação de ${item.name} na sua foto` : 'Sua selfie original'} />
          <figcaption>{displayingResult ? 'Simulação por IA. O resultado real pode variar.' : 'Foto original'}</figcaption>
        </figure>
      )}
      {selfieUrl && !result && (
        <>
          <label className="try-on-consent">
            <input type="checkbox" checked={consented} disabled={busy}
              onChange={event => setConsented(event.target.checked)} />
            Autorizo o envio desta foto à Cloudflare para gerar minha simulação de tranças por IA.
          </label>
          <button className="button full" type="button" disabled={busy || !consented} onClick={generate}>
            <Sparkles size={18} aria-hidden="true" /> {busy ? 'Gerando simulação…' : 'Gerar simulação grátis'}
          </button>
        </>
      )}
      {error && <p className="try-on-error" role="alert">{error}</p>}
      {resultUrl && (
        <button className="button outline try-on-original" type="button" aria-pressed={showOriginal} onClick={() => setShowOriginal(current => !current)}>
          Ver foto original
        </button>
      )}
      {selfie && <>
        <button type="button" className="try-on-clear" onClick={removePhoto}>
          {busy ? 'Parar e remover foto' : 'Remover foto e retirar autorização'}
        </button>
        <p className="try-on-privacy">Remover a foto ou fechar apaga a prévia e a autorização deste provador. Um envio já iniciado pode ser processado.</p>
      </>}
      <Link className={`button full ${result ? '' : 'outline'}`} to={`/agendar/${item.id}`}>Agendar este modelo</Link>
    </div>
  );
}

export function BraidTryOn({ item }: { item: Service }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const close = () => dialogRef.current?.close();
    window.addEventListener('pagehide', close);
    return () => window.removeEventListener('pagehide', close);
  }, []);
  if (!tryOnEnabled) return null;

  return (
    <>
      <button className="button outline full try-on-trigger" type="button" onClick={() => {
        dialogRef.current?.showModal();
        setOpen(true);
      }}>
        <Sparkles size={18} aria-hidden="true" /> Experimentar na minha foto
      </button>
      <dialog className="try-on-dialog" ref={dialogRef} aria-labelledby={titleId} onClose={() => setOpen(false)}>
        <div className="try-on-heading">
          <h2 id={titleId}>Provador de tranças</h2>
          <button className="round" type="button" aria-label="Fechar provador" onClick={() => { setOpen(false); dialogRef.current?.close(); }}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {open && <TryOnContent item={item} />}
      </dialog>
    </>
  );
}
