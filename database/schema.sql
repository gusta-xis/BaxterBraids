BEGIN;
CREATE TABLE migrations(version integer PRIMARY KEY, applied_at timestamptz DEFAULT now());
CREATE TABLE "user"(id text PRIMARY KEY,name text NOT NULL,email text UNIQUE NOT NULL,"emailVerified" boolean DEFAULT false NOT NULL,image text);
CREATE TABLE session(id text PRIMARY KEY, token text UNIQUE NOT NULL,"expiresAt" timestamptz NOT NULL,"userId" text NOT NULL REFERENCES "user" ON DELETE CASCADE,"ipAddress" text,"userAgent" text);
CREATE INDEX session_owner ON session("userId");
CREATE TABLE account(id text PRIMARY KEY,"userId" text NOT NULL REFERENCES "user" ON DELETE CASCADE,"accountId" text NOT NULL,"providerId" text NOT NULL,password text,"accessToken" text,"refreshToken" text,"idToken" text,"accessTokenExpiresAt" timestamptz,"refreshTokenExpiresAt" timestamptz,scope text, UNIQUE("providerId","accountId"));
CREATE INDEX account_owner ON account("userId");
CREATE TABLE verification(id text PRIMARY KEY,identifier text NOT NULL,value text NOT NULL,"expiresAt" timestamptz NOT NULL);
CREATE INDEX verification_lookup ON verification(identifier);
CREATE TABLE profiles(id text PRIMARY KEY REFERENCES "user",role text NOT NULL DEFAULT 'none' CHECK(role IN ('none','admin')), phone text,preferences jsonb NOT NULL DEFAULT '{}');
CREATE TABLE settings(id boolean PRIMARY KEY DEFAULT true CHECK(id),business text NOT NULL DEFAULT 'Baxter Braids',whatsapp text,instagram text DEFAULT 'baxter_braids',address text);
CREATE TABLE hours(day int CHECK(day BETWEEN 0 AND 6),opens time,closes time NOT NULL,PRIMARY KEY(day,opens), CHECK(opens<closes));
CREATE TABLE blocked(day date PRIMARY KEY);
CREATE TABLE categories(name text PRIMARY KEY);
CREATE TABLE photos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bytes bytea NOT NULL CHECK(octet_length(bytes) BETWEEN 1 AND 5242880));
CREATE TABLE services(id text PRIMARY KEY DEFAULT gen_random_uuid()::text,name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),category text NOT NULL REFERENCES categories,price numeric(10,2) NOT NULL CHECK(price>=0),duration text NOT NULL,minutes int CHECK(minutes BETWEEN 1 AND 1439),maintenance text NOT NULL,image text NOT NULL,description text NOT NULL,care text NOT NULL,subtitle text DEFAULT '',active boolean NOT NULL DEFAULT false,featured boolean NOT NULL DEFAULT false, archived boolean NOT NULL DEFAULT false,views bigint NOT NULL DEFAULT 0 CHECK(views>=0),reference text UNIQUE CHECK(reference=id),CHECK(NOT (active AND archived)));
CREATE INDEX catalog ON services(category,featured) WHERE active;
CREATE TABLE clients(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,phone text);
CREATE INDEX client_search ON clients(lower(name));
CREATE TABLE bookings(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),client uuid NOT NULL REFERENCES clients,service text NOT NULL REFERENCES services,snapshot jsonb NOT NULL,starts timestamptz NOT NULL,ends timestamptz NOT NULL,status text NOT NULL DEFAULT 'Pendente' CHECK(status IN ('Pendente','Confirmado','Cancelado','Concluído')),notes text,internal text,request_id uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),CHECK(ends>starts),EXCLUDE USING gist(tstzrange(starts,ends,'[)') WITH &&) WHERE(status <> 'Cancelado'));
CREATE INDEX schedule ON bookings(starts,status);
CREATE INDEX history ON bookings(service,client);
CREATE FUNCTION validate_slot() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s services%ROWTYPE; local_start timestamp; local_end timestamp;
BEGIN
 IF TG_OP='UPDATE' THEN
 IF NEW.service<>OLD.service OR NEW.client<>OLD.client THEN RAISE EXCEPTION 'immutable'; END IF;
 NEW.snapshot:=OLD.snapshot;
 IF NEW.starts=OLD.starts AND (OLD.status<>'Cancelado' OR NEW.status='Cancelado') THEN NEW.ends:=OLD.ends; RETURN NEW; END IF;
 END IF;
 SELECT * INTO STRICT s FROM services WHERE id=NEW.service AND active AND minutes IS NOT NULL FOR SHARE;
 IF NEW.starts<=now() THEN RAISE EXCEPTION 'past'; END IF;
 NEW.ends:=NEW.starts+make_interval(mins=>s.minutes);
 IF TG_OP='INSERT' THEN NEW.snapshot:=to_jsonb(s); END IF;
 local_start:=NEW.starts AT TIME ZONE 'America/Sao_Paulo';
 local_end:=NEW.ends AT TIME ZONE 'America/Sao_Paulo';
 IF local_start::date<>local_end::date OR EXISTS(SELECT FROM blocked WHERE day=local_start::date)
 OR NOT EXISTS(SELECT FROM hours WHERE day=extract(dow from local_start) AND opens<=local_start::time AND closes>=local_end::time)
 THEN RAISE EXCEPTION 'unavailable'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER check_slot BEFORE INSERT OR UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION validate_slot();
CREATE TABLE reviews(booking uuid PRIMARY KEY REFERENCES bookings,rating int NOT NULL CHECK(rating BETWEEN 1 AND 5),comment text);
CREATE TABLE conversations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),client uuid UNIQUE NOT NULL REFERENCES clients,secret_hash text UNIQUE NOT NULL,archived boolean DEFAULT false NOT NULL);
CREATE TABLE messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),conversation uuid NOT NULL REFERENCES conversations,author text REFERENCES profiles,body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 2000),seen boolean DEFAULT false NOT NULL);
CREATE TABLE notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),recipient text NOT NULL REFERENCES profiles,kind text NOT NULL,booking uuid REFERENCES bookings,message uuid REFERENCES messages,seen boolean NOT NULL DEFAULT false,CHECK(num_nonnulls(booking,message)=1));
CREATE INDEX inbox ON notifications(recipient,seen);
CREATE TABLE audit(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,actor text NOT NULL REFERENCES profiles,action text NOT NULL,target text);
CREATE FUNCTION stamp() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW."updatedAt":=now(); RETURN NEW; END $$;
DO $$ DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['user','session','account','verification','profiles','settings','hours','blocked','categories','photos','services','clients','bookings','reviews','conversations','messages','notifications','audit'] LOOP
 EXECUTE format('ALTER TABLE %I ADD COLUMN "createdAt" timestamptz NOT NULL DEFAULT now(), ADD COLUMN "updatedAt" timestamptz NOT NULL DEFAULT now()',t);
 EXECUTE format('CREATE TRIGGER stamp BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION stamp()',t);
 END LOOP;
END $$;
CREATE INDEX thread ON messages(conversation,"createdAt");
INSERT INTO migrations(version) VALUES (1);
COMMIT;
