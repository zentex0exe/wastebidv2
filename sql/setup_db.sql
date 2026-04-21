-- ==========================================
-- 🛠️ WASTE BID COMPLETE DATABASE SETUP
-- ==========================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLES
CREATE TABLE IF NOT EXISTS public.users (
    id SERIAL PRIMARY KEY,
    auth_id UUID UNIQUE, 
    email TEXT UNIQUE NOT NULL,
    username TEXT,
    phone TEXT,
    role TEXT DEFAULT 'bidder',
    avatar_url TEXT,
    password_hash TEXT, 
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.wallets (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,
    balance NUMERIC DEFAULT 0 CHECK (balance >= 0),
    held_balance NUMERIC DEFAULT 0 CHECK (held_balance >= 0),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.waste_listings (
    id SERIAL PRIMARY KEY,
    owner_id INT REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT,
    location TEXT,
    lat NUMERIC,
    lng NUMERIC,
    start_price NUMERIC NOT NULL,
    current_price NUMERIC NOT NULL,
    min_increment NUMERIC DEFAULT 100,
    buy_it_now_price NUMERIC,
    start_time TIMESTAMPTZ DEFAULT NOW(),
    end_time TIMESTAMPTZ NOT NULL,
    status TEXT DEFAULT 'open',
    payment_status TEXT DEFAULT 'pending',
    image_urls TEXT[] DEFAULT '{}',
    current_bidder_id INT REFERENCES public.users(id),
    version INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bid_logs (
    id SERIAL PRIMARY KEY,
    listing_id INT REFERENCES public.waste_listings(id) ON DELETE CASCADE,
    user_id INT REFERENCES public.users(id),
    amount NUMERIC NOT NULL,
    action TEXT DEFAULT 'bid',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transactions (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES public.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT,
    message TEXT,
    type TEXT DEFAULT 'system',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. WALLET TRIGGER
CREATE OR REPLACE FUNCTION public.handle_new_user_wallet()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.wallets (user_id, balance, held_balance)
    VALUES (NEW.id, 0, 0);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_user_created ON public.users;
CREATE TRIGGER on_user_created
    AFTER INSERT ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_wallet();

-- 4. RPC FUNCTIONS

-- PLACE BID
CREATE OR REPLACE FUNCTION public.place_bid(
    arg_listing_id INT,
    arg_bid_amount NUMERIC,
    arg_version INT
)
RETURNS VOID AS $$
DECLARE
    row_user_id INT;
    row_user_email TEXT;
    row_listing RECORD;
    old_bidder_id INT;
    old_bid_amount NUMERIC;
BEGIN
    row_user_email := auth.jwt() ->> 'email';
    SELECT id INTO row_user_id FROM public.users WHERE email = row_user_email;
    IF row_user_id IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;

    SELECT * INTO row_listing FROM public.waste_listings WHERE id = arg_listing_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
    IF row_listing.status != 'open' OR row_listing.end_time < NOW() THEN RAISE EXCEPTION 'Auction closed'; END IF;
    IF row_listing.version != arg_version THEN RAISE EXCEPTION 'Data mismatch'; END IF;
    IF arg_bid_amount < row_listing.current_price + row_listing.min_increment THEN RAISE EXCEPTION 'Bid too low'; END IF;

    IF (SELECT balance FROM public.wallets WHERE user_id = row_user_id) < arg_bid_amount THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    old_bidder_id := row_listing.current_bidder_id;
    old_bid_amount := row_listing.current_price;
    IF old_bidder_id IS NOT NULL THEN
        UPDATE public.wallets SET held_balance = GREATEST(held_balance - old_bid_amount, 0), balance = balance + old_bid_amount WHERE user_id = old_bidder_id;
    END IF;

    UPDATE public.wallets SET balance = balance - arg_bid_amount, held_balance = held_balance + arg_bid_amount WHERE user_id = row_user_id;
    UPDATE public.waste_listings SET current_price = arg_bid_amount, current_bidder_id = row_user_id, version = version + 1 WHERE id = arg_listing_id;
    INSERT INTO public.bid_logs (listing_id, user_id, amount, action) VALUES (arg_listing_id, row_user_id, arg_bid_amount, 'bid');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- BUY NOW
CREATE OR REPLACE FUNCTION public.buy_now(arg_listing_id INT)
RETURNS VOID AS $$
DECLARE
    row_user_id INT;
    row_user_email TEXT;
    row_listing RECORD;
BEGIN
    row_user_email := auth.jwt() ->> 'email';
    SELECT id INTO row_user_id FROM public.users WHERE email = row_user_email;
    IF row_user_id IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;

    SELECT * INTO row_listing FROM public.waste_listings WHERE id = arg_listing_id FOR UPDATE;
    IF row_listing.status != 'open' THEN RAISE EXCEPTION 'Not available'; END IF;
    IF (SELECT balance FROM public.wallets WHERE user_id = row_user_id) < row_listing.buy_it_now_price THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    IF row_listing.current_bidder_id IS NOT NULL THEN
        UPDATE public.wallets SET held_balance = GREATEST(held_balance - row_listing.current_price, 0), balance = balance + row_listing.current_price WHERE user_id = row_listing.current_bidder_id;
    END IF;

    UPDATE public.wallets SET balance = balance - row_listing.buy_it_now_price WHERE user_id = row_user_id;
    UPDATE public.wallets SET held_balance = held_balance + row_listing.buy_it_now_price WHERE user_id = row_listing.owner_id;
    UPDATE public.waste_listings SET status = 'sold', payment_status = 'escrow', current_price = buy_it_now_price, current_bidder_id = row_user_id, end_time = NOW() WHERE id = arg_listing_id;
    INSERT INTO public.transactions (user_id, type, amount, description) VALUES (row_user_id, 'purchase', -row_listing.buy_it_now_price, 'Buy Now: ' || row_listing.title);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- CONFIRM RECEIPT
CREATE OR REPLACE FUNCTION public.confirm_receipt(arg_listing_id INT)
RETURNS VOID AS $$
DECLARE
    row_user_id INT;
    row_user_email TEXT;
    row_listing RECORD;
    payout_val NUMERIC;
BEGIN
    row_user_email := auth.jwt() ->> 'email';
    SELECT id INTO row_user_id FROM public.users WHERE email = row_user_email;
    SELECT * INTO row_listing FROM public.waste_listings WHERE id = arg_listing_id;
    IF row_listing.current_bidder_id != row_user_id THEN RAISE EXCEPTION 'Not the winner'; END IF;

    payout_val := row_listing.current_price * 0.90;
    UPDATE public.wallets SET balance = balance + payout_val, held_balance = GREATEST(held_balance - row_listing.current_price, 0) WHERE user_id = row_listing.owner_id;
    UPDATE public.waste_listings SET payment_status = 'completed' WHERE id = arg_listing_id;
    INSERT INTO public.transactions (user_id, type, amount, description) VALUES (row_listing.owner_id, 'deposit', payout_val, 'Payout: ' || row_listing.title);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- END EXPIRED
CREATE OR REPLACE FUNCTION public.end_expired_auctions()
RETURNS VOID AS $$
DECLARE
    row_listing RECORD;
BEGIN
    FOR row_listing IN SELECT * FROM public.waste_listings WHERE status = 'open' AND end_time < NOW() FOR UPDATE SKIP LOCKED LOOP
        IF row_listing.current_bidder_id IS NOT NULL THEN
            UPDATE public.wallets SET held_balance = GREATEST(held_balance - row_listing.current_price, 0) WHERE user_id = row_listing.current_bidder_id;
            UPDATE public.wallets SET held_balance = held_balance + row_listing.current_price WHERE user_id = row_listing.owner_id;
            UPDATE public.waste_listings SET status = 'sold', payment_status = 'escrow' WHERE id = row_listing.id;
        ELSE
            UPDATE public.waste_listings SET status = 'expired' WHERE id = row_listing.id;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waste_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profile view" ON public.users FOR SELECT USING (auth.jwt() ->> 'email' = email);
CREATE POLICY "Listings view" ON public.waste_listings FOR SELECT USING (TRUE);
CREATE POLICY "Listing manage" ON public.waste_listings FOR ALL USING (EXISTS (SELECT 1 FROM public.users WHERE email = (auth.jwt() ->> 'email') AND id = owner_id));
CREATE POLICY "Wallet view" ON public.wallets FOR SELECT USING (EXISTS (SELECT 1 FROM public.users WHERE email = (auth.jwt() ->> 'email') AND id = user_id));
CREATE POLICY "Noti view" ON public.notifications FOR SELECT USING (EXISTS (SELECT 1 FROM public.users WHERE email = (auth.jwt() ->> 'email') AND id = user_id));
