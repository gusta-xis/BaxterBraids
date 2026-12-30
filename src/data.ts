export const categories = ['Box Braids', 'Knotless', 'Trança Rasteira', 'Boxeadora', 'Nagô', 'Fulani Braids'] as const;

// Posições nas pranchetas mobile, em pixels, antes de escalar para a tela.
type PhotoFrame = [width: number, height: number, x: number, y: number];

export type Service = {
  id: string;
  name: string;
  category: typeof categories[number];
  curls?: boolean;
  price: number;
  startingAt?: boolean;
  duration: string;
  maintenance: string;
  image: string;
  cardFrame?: PhotoFrame;
  detailFrame?: PhotoFrame;
  mirrorDetail?: boolean;
  subtitle: string;
  description: string;
  care: string;
};

// Os IDs são públicos e também identificam a referência do provador.
export const services: Service[] = [
  {
    id: 'estilo-7', name: 'Box Braids', category: 'Box Braids',
    image: '/assets/catalog-06.jpg',
    cardFrame: [165, 219, 0, -38], detailFrame: [413, 551, -23, -87],
    price: 395, duration: 'até 3 meses', maintenance: '8–12 sem.',
    subtitle: 'Versátil, prática e de longa duração.',
    description: 'Tranças individuais com nó na raiz, que proporcionam um visual marcante e versátil, com ótima durabilidade.',
    care: 'Lave 1 vez por semana ou, se necessário, até 2 vezes. Utilize apenas shampoo diluído em água e durma sempre com touca de cetim para preservar as tranças e reduzir o frizz.',
  },
  {
    id: 'estilo-2', name: 'Knotless', category: 'Knotless',
    image: '/assets/catalog-20.jpg',
    cardFrame: [165, 292, 0, -67], detailFrame: [418, 743, -14, -192],
    price: 395, duration: 'até 2 meses', maintenance: '8–10 sem.',
    subtitle: 'Leve, confortável e ideal para couro cabeludo sensível.',
    description: 'Tranças individuais sem nó na raiz, proporcionando menos tensão e mais conforto para pessoas com maior sensibilidade no couro cabeludo.',
    care: 'Lave 1 vez por semana ou, se necessário, até 2 vezes. Utilize apenas shampoo diluído em água e durma sempre com touca de cetim para preservar as tranças e reduzir o frizz.',
  },
  {
    id: 'estilo-8', name: 'Box Braids com Cachos', category: 'Box Braids', curls: true,
    image: '/assets/catalog-11.jpg',
    cardFrame: [165, 218, 0, -18], detailFrame: [398, 531, -5, -36],
    price: 495, duration: 'até 2 meses e meio', maintenance: '8–10 sem.',
    subtitle: 'Marcante, versátil e com acabamento em cachos.',
    description: 'Tranças individuais com nó na raiz e acabamento em cachos, criando um visual volumoso, marcante e versátil.',
    care: 'Lave 1 vez por semana ou, se necessário, até 2 vezes. Use shampoo diluído em água e um óleo fluido para desembaraçar e manter os cachos. Durma sempre com touca de cetim.',
  },
  {
    id: 'estilo-9', name: 'Knotless com Cachos', category: 'Knotless', curls: true,
    image: '/assets/knotless-cachos.jpg',
    cardFrame: [181, 241, -8, -28], detailFrame: [390, 520, 0, -43],
    price: 495, duration: 'até 2 meses', maintenance: '8–10 sem.',
    subtitle: 'Leve, delicada e com cachos para um visual marcante.',
    description: 'Tranças individuais sem nó na raiz, indicadas para couro cabeludo mais sensível, com acabamento em cachos para um visual leve e volumoso.',
    care: 'Lave 1 vez por semana ou, se necessário, até 2 vezes. Use shampoo diluído em água e óleo fluido para desembaraçar e manter os cachos. Durma com touca de cetim.',
  },
  {
    id: 'estilo-10', name: 'Big Knotless', category: 'Knotless',
    image: '/assets/catalog-17.jpg',
    cardFrame: [167, 222, -2, -35], detailFrame: [442, 589, -26, -94],
    price: 195, duration: 'até 1 mês e meio', maintenance: '4–6 sem.',
    subtitle: 'Grossa, prática e confortável para o couro cabeludo.',
    description: 'Tranças individuais sem nó na raiz, proporcionando menos tensão e mais conforto para pessoas com maior sensibilidade no couro cabeludo.',
    care: 'Lave 1 vez por semana ou, se necessário, até 2 vezes. Utilize apenas shampoo diluído em água e durma sempre com touca de cetim para preservar as tranças e reduzir o frizz.',
  },
  {
    id: 'estilo-12', name: 'Big Knotless com Cachos', category: 'Knotless', curls: true,
    image: '/assets/catalog-03.jpg',
    cardFrame: [168, 224, -2, -34], detailFrame: [402, 536, -6, -81],
    price: 295, duration: 'até 1 mês e meio', maintenance: '4–6 sem.',
    subtitle: 'Volumosa, confortável e com acabamento em cachos.',
    description: 'Tranças maiores e sem nó na raiz, combinadas com cachos para um visual volumoso e marcante, mantendo mais conforto no couro cabeludo.',
    care: 'Lave 1 vez por semana ou, se necessário, até 2 vezes. Use shampoo diluído em água e óleo fluido para desembaraçar e manter os cachos. Durma com touca de cetim.',
  },
  {
    id: 'estilo-14', name: 'Trança Rasteira sem Jumbo', category: 'Trança Rasteira',
    image: '/assets/catalog-09.jpg',
    cardFrame: [171, 228, -2, -42], detailFrame: [390, 520, 0, -90],
    price: 100, startingAt: true, duration: 'até 2 semanas e meia', maintenance: '2–3 sem.',
    subtitle: 'Natural, prática e sem extensão.',
    description: 'Trança rasteira feita com o próprio cabelo, sem utilização de extensão de jumbo, ideal para um visual mais natural e delicado.',
    care: 'Lave 1 vez por semana usando apenas shampoo diluído em água. Durma sempre com touca de cetim.',
  },
  {
    id: 'estilo-15', name: 'Trança Rasteira com Jumbo', category: 'Trança Rasteira',
    image: '/assets/home-08.jpg',
    cardFrame: [165, 220, 0, -24], detailFrame: [430, 573, -40, -83],
    price: 180, startingAt: true, duration: 'até 3 semanas', maintenance: '2–3 sem.',
    subtitle: 'Versátil, estilosa e com extensão.',
    description: 'Trança rasteira feita com extensão de jumbo, permitindo diferentes estilos e acabamentos.',
    care: 'Lave 1 vez por semana usando apenas shampoo diluído em água. Durma sempre com touca de cetim.',
  },
  {
    id: 'estilo-17', name: 'Trança Rasteira com Cachos', category: 'Trança Rasteira', curls: true,
    image: '/assets/home-05.jpg',
    cardFrame: [168, 224, -3, -38], detailFrame: [390, 520, 0, -74],
    price: 260, startingAt: true, duration: 'até 3 semanas', maintenance: '2–3 sem.',
    subtitle: 'Estilosa, versátil e com acabamento em cachos.',
    description: 'Trança rasteira com extensão de jumbo e acabamento em cachos, combinando praticidade com um visual volumoso e marcante.',
    care: 'Lave 1 vez por semana usando shampoo diluído em água. Use óleo fluido para desembaraçar e manter os cachos. Durma com touca de cetim.',
  },
  {
    id: 'estilo-1', name: 'Boxeadora sem Jumbo', category: 'Boxeadora',
    image: '/assets/catalog-07.jpg',
    cardFrame: [165, 218, 0, -23], detailFrame: [390, 518, 0, -88],
    price: 75, duration: 'até 1 semana', maintenance: 'até 1 sem.',
    subtitle: 'Prática, esportiva e sem extensão.',
    description: 'Nagô no estilo boxeadora, feita sem extensão de jumbo, ideal para um visual prático e esportivo.',
    care: 'Não é necessário lavar durante o período de uso. Durma sempre com touca de cetim para preservar as tranças.',
  },
  {
    id: 'estilo-3', name: 'Boxeadora com Jumbo', category: 'Boxeadora',
    image: '/assets/catalog-01.png',
    cardFrame: [195, 261, 0, -64], detailFrame: [409, 545, 0, -99],
    price: 130, duration: 'até 1 semana', maintenance: '1–2 sem.',
    subtitle: 'Prática, marcante e com extensão.',
    description: 'Nagô no estilo boxeadora com extensão de jumbo, proporcionando um visual marcante e prático.',
    care: 'Lave somente quando necessário e durma sempre com touca de cetim.',
  },
  {
    id: 'estilo-4', name: 'Boxeadora com Cachos', category: 'Boxeadora', curls: true,
    image: '/assets/catalog-12.jpg',
    cardFrame: [168, 224, 0, -17], detailFrame: [390, 520, 0, -61],
    price: 230, duration: 'até 1 semana e meia', maintenance: '1–2 sem.',
    subtitle: 'Esportiva, marcante e com acabamento em cachos.',
    description: 'Nagô no estilo boxeadora com extensão de jumbo e acabamento em cachos para um visual moderno e marcante.',
    care: 'Lave somente quando necessário e durma sempre com touca de cetim para preservar as tranças e os cachos.',
  },
  {
    id: 'estilo-5', name: 'Nagô até a metade da cabeça', category: 'Nagô',
    image: '/assets/nago-metade.webp',
    cardFrame: [176, 220, -2, -20], detailFrame: [390, 488, 0, -43],
    price: 75, duration: 'até 2 semanas e meia', maintenance: '2–3 sem.',
    subtitle: 'Prática, delicada e ideal para diferentes estilos.',
    description: 'Nagô feita somente até a metade da cabeça, criando um acabamento versátil e elegante.',
    care: 'Lave quando houver necessidade e durma sempre com touca de cetim.',
  },
  {
    id: 'estilo-6', name: 'Nagô Topo', category: 'Nagô',
    image: '/assets/catalog-14.jpg',
    cardFrame: [189, 253, -12, -53], detailFrame: [469, 625, 0, -143],
    price: 45, duration: 'até 2 semanas e meia', maintenance: '2–3 sem.',
    subtitle: 'Delicada, prática e estilosa.',
    description: 'Nagô feita somente no topo da cabeça, ideal para complementar diferentes penteados e estilos.',
    care: 'Lave quando houver necessidade e durma sempre com touca de cetim.',
  },
  {
    id: 'estilo-11', name: 'Nagô Masculina sem Jumbo', category: 'Nagô',
    image: '/assets/catalog-19.jpg',
    cardFrame: [212, 283, -30, -44], detailFrame: [506, 674, -58, -112], mirrorDetail: true,
    price: 95, startingAt: true, duration: 'até 3 semanas', maintenance: '2–3 sem.',
    subtitle: 'Clássica, prática e sem extensão.',
    description: 'Nagô masculina feita sem extensão de jumbo, proporcionando um visual prático, alinhado e versátil.',
    care: 'Lave 1 vez por semana usando apenas shampoo diluído em água. Durma sempre com touca de cetim.',
  },
  {
    id: 'estilo-13', name: 'Nagô Masculina com Jumbo', category: 'Nagô',
    image: '/assets/nago-masculina-jumbo.jpg',
    cardFrame: [204, 272, -11, -50], detailFrame: [417, 555, -11, -102],
    price: 145, startingAt: true, duration: 'até 1 mês', maintenance: '3–4 sem.',
    subtitle: 'Marcante, versátil e com extensão.',
    description: 'Nagô masculina feita com extensão de jumbo, proporcionando mais comprimento e possibilidades de estilo.',
    care: 'Lave 1 vez por semana usando apenas shampoo diluído em água. Durma sempre com touca de cetim.',
  },
  {
    id: 'estilo-16', name: 'Fulani Braids', category: 'Fulani Braids',
    image: '/assets/catalog-04.jpg',
    cardFrame: [165, 225, 0, -27], detailFrame: [432, 593, -42, -58],
    price: 395, startingAt: true, duration: 'até 2 meses', maintenance: 'até 8 sem.',
    subtitle: 'Elegante, marcante e cheia de personalidade.',
    description: 'Tranças soltas na parte de trás e nagô em formato de tiara na frente, feitas com extensão de jumbo. Possui possibilidade de manutenção.',
    care: 'Lave 1 vez por semana ou, se necessário, até 2 vezes. Use apenas shampoo diluído em água e durma com touca de cetim.',
  },
  {
    id: 'estilo-18', name: 'Fulani Braids com Cachos', category: 'Fulani Braids', curls: true,
    image: '/assets/catalog-08.jpg',
    cardFrame: [169, 225, 0, -40], detailFrame: [390, 520, 0, -95],
    price: 495, startingAt: true, duration: 'até 2 meses', maintenance: 'até 8 sem.',
    subtitle: 'Elegante, volumosa e com acabamento em cachos.',
    description: 'Tranças soltas na parte de trás e nagô em formato de tiara na frente, com extensão de jumbo e acabamento em cachos. Possui possibilidade de manutenção.',
    care: 'Lave 1 vez por semana ou, se necessário, até 2 vezes. Use shampoo diluído em água e óleo fluido para desembaraçar e manter os cachos. Durma sempre com touca de cetim.',
  },
];

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: 'BRL', minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function priceLabel(item: Service) {
  return (item.startingAt ? 'a partir de ' : '') + currency.format(item.price);
}
