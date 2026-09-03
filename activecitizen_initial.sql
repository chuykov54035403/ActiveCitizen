--
-- PostgreSQL database dump
--

\restrict Q6S0gZoP2ChEA2f0018XlfHfKUXLLCscGbt3ANh485skX1ijmkIToTQNiGdwd7r

-- Dumped from database version 17.6 (Debian 17.6-2.pgdg13+1)
-- Dumped by pg_dump version 17.6 (Debian 17.6-2.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY "public"."votes" DROP CONSTRAINT IF EXISTS "votes_user_id_fkey";
ALTER TABLE IF EXISTS ONLY "public"."votes" DROP CONSTRAINT IF EXISTS "votes_question_id_fkey";
ALTER TABLE IF EXISTS ONLY "public"."votes" DROP CONSTRAINT IF EXISTS "votes_option_id_fkey";
ALTER TABLE IF EXISTS ONLY "public"."questions" DROP CONSTRAINT IF EXISTS "questions_poll_id_fkey";
ALTER TABLE IF EXISTS ONLY "public"."options" DROP CONSTRAINT IF EXISTS "options_question_id_fkey";
DROP INDEX IF EXISTS "public"."ix_votes_id";
DROP INDEX IF EXISTS "public"."ix_users_id";
DROP INDEX IF EXISTS "public"."ix_users_email";
DROP INDEX IF EXISTS "public"."ix_questions_id";
DROP INDEX IF EXISTS "public"."ix_polls_id";
DROP INDEX IF EXISTS "public"."ix_options_id";
ALTER TABLE IF EXISTS ONLY "public"."votes" DROP CONSTRAINT IF EXISTS "votes_pkey";
ALTER TABLE IF EXISTS ONLY "public"."users" DROP CONSTRAINT IF EXISTS "users_pkey";
ALTER TABLE IF EXISTS ONLY "public"."users" DROP CONSTRAINT IF EXISTS "users_email_key";
ALTER TABLE IF EXISTS ONLY "public"."questions" DROP CONSTRAINT IF EXISTS "questions_pkey";
ALTER TABLE IF EXISTS ONLY "public"."polls" DROP CONSTRAINT IF EXISTS "polls_pkey";
ALTER TABLE IF EXISTS ONLY "public"."options" DROP CONSTRAINT IF EXISTS "options_pkey";
ALTER TABLE IF EXISTS "public"."votes" ALTER COLUMN "id" DROP DEFAULT;
ALTER TABLE IF EXISTS "public"."users" ALTER COLUMN "id" DROP DEFAULT;
ALTER TABLE IF EXISTS "public"."questions" ALTER COLUMN "id" DROP DEFAULT;
ALTER TABLE IF EXISTS "public"."polls" ALTER COLUMN "id" DROP DEFAULT;
ALTER TABLE IF EXISTS "public"."options" ALTER COLUMN "id" DROP DEFAULT;
DROP SEQUENCE IF EXISTS "public"."votes_id_seq";
DROP TABLE IF EXISTS "public"."votes";
DROP SEQUENCE IF EXISTS "public"."users_id_seq";
DROP TABLE IF EXISTS "public"."users";
DROP SEQUENCE IF EXISTS "public"."questions_id_seq";
DROP TABLE IF EXISTS "public"."questions";
DROP SEQUENCE IF EXISTS "public"."polls_id_seq";
DROP TABLE IF EXISTS "public"."polls";
DROP SEQUENCE IF EXISTS "public"."options_id_seq";
DROP TABLE IF EXISTS "public"."options";
--
-- Name: SCHEMA "public"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA "public" IS 'standard public schema';


SET default_tablespace = '';

SET default_table_access_method = "heap";

--
-- Name: options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE "public"."options" (
    "id" integer NOT NULL,
    "question_id" integer NOT NULL,
    "text" character varying(500) NOT NULL,
    "order" integer
);


--
-- Name: options_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE "public"."options_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    MAXVALUE 2147483647
    CACHE 1;


--
-- Name: options_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE "public"."options_id_seq" OWNED BY "public"."options"."id";


--
-- Name: polls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE "public"."polls" (
    "id" integer NOT NULL,
    "title" character varying(500) NOT NULL,
    "description" "text",
    "is_active" boolean,
    "created_at" timestamp(6) with time zone DEFAULT "now"(),
    "ends_at" timestamp(6) with time zone,
    "city" character varying(100),
    "district" character varying(100)
);


--
-- Name: polls_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE "public"."polls_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    MAXVALUE 2147483647
    CACHE 1;


--
-- Name: polls_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE "public"."polls_id_seq" OWNED BY "public"."polls"."id";


--
-- Name: questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE "public"."questions" (
    "id" integer NOT NULL,
    "poll_id" integer NOT NULL,
    "text" "text" NOT NULL,
    "question_type" character varying(50) NOT NULL,
    "order" integer
);


--
-- Name: questions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE "public"."questions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    MAXVALUE 2147483647
    CACHE 1;


--
-- Name: questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE "public"."questions_id_seq" OWNED BY "public"."questions"."id";


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE "public"."users" (
    "id" integer NOT NULL,
    "email" character varying(255) NOT NULL,
    "hashed_password" character varying(255) NOT NULL,
    "full_name" character varying(255),
    "role" character varying(50),
    "is_active" boolean,
    "created_at" timestamp(6) with time zone DEFAULT "now"(),
    "city" character varying(100),
    "district" character varying(100)
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE "public"."users_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    MAXVALUE 2147483647
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE "public"."users_id_seq" OWNED BY "public"."users"."id";


--
-- Name: votes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE "public"."votes" (
    "id" integer NOT NULL,
    "question_id" integer NOT NULL,
    "option_id" integer,
    "text_answer" "text",
    "user_id" integer,
    "created_at" timestamp(6) with time zone DEFAULT "now"()
);


--
-- Name: votes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE "public"."votes_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    MAXVALUE 2147483647
    CACHE 1;


--
-- Name: votes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE "public"."votes_id_seq" OWNED BY "public"."votes"."id";


--
-- Name: options id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."options" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."options_id_seq"'::"regclass");


--
-- Name: polls id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."polls" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."polls_id_seq"'::"regclass");


--
-- Name: questions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."questions" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."questions_id_seq"'::"regclass");


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."users" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."users_id_seq"'::"regclass");


--
-- Name: votes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."votes" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."votes_id_seq"'::"regclass");


--
-- Data for Name: options; Type: TABLE DATA; Schema: public; Owner: -
--

COPY "public"."options" ("id", "question_id", "text", "order") FROM stdin;
1	1	Детская площадка	1
2	1	Спортивная площадка	2
3	1	Зона отдыха с лавочками	3
4	1	Парковка для велосипедов	4
5	1	Цветочные клумбы	5
6	2	Освещение вдоль дорожек	1
7	2	Видеонаблюдение	2
8	2	Контейнеры для раздельного сбора мусора	3
9	2	Wi-Fi зона	4
10	2	Скворечники и кормушки для птиц	5
11	4	Концерты и выступления	1
12	4	Мастер-классы для детей	2
13	4	Спортивные соревнования	3
14	4	Кино под открытым небом	4
15	4	Ярмарки и выставки	5
16	4	Новогодние мероприятия	6
17	5	Будние дни (с 18:00)	1
18	5	Суббота (день)	2
19	5	Суббота (вечер)	3
20	5	Воскресенье	4
21	7	Нехватка парковочных мест	1
22	7	Плохое состояние дорог	2
23	7	Недостаточный общественный транспорт	3
24	7	Отсутствие светофоров на перекрёстках	4
25	7	Проблемы с такси и каршерингом	5
26	9	Парк Дружбы	1
27	9	Лианозовский парк	2
28	9	Парк по Берёзовой роще	3
29	10	Беговые дорожки	1
30	10	Пункты проката	2
31	10	Пикниковые зоны	3
32	10	Детские площадки	4
33	11	Во дворах жилых домов	1
34	11	Вдоль дорог	2
35	11	В парках и скверах	3
36	11	На территориях школ и детсадов	4
37	12	Да, регулярно	1
38	12	Да, иногда	2
39	12	Нет, нет времени	3
40	12	Нет, не считаю нужным	4
41	14	Театральные постановки	1
42	14	Музыкальные концерты	2
43	14	Художественные выставки	3
44	14	Литературные вечера	4
45	14	Киноклубы	5
46	15	Раз в неделю и чаще	1
47	15	2-3 раза в месяц	2
48	15	Раз в месяц	3
49	15	Реже раза в месяц	4
50	16	Приморская набережная	1
51	16	Набережная реки Смоленки	2
52	16	Набережная реки Карповки	3
53	17	Велодорожки	1
54	17	Скамейки и урны	2
55	17	Кафе и точки питания	3
56	17	Пункты проката	4
57	17	Детские площадки	5
58	18	Бассейн	1
59	18	Футбольное поле	2
60	18	Ледовый дворец	3
61	18	Теннисные корты	4
62	18	Тренажёрный зал	5
63	19	Плавание	1
64	19	Футбол	2
65	19	Хоккей	3
66	19	Волейбол	4
67	19	Бег	5
68	19	Йога	6
69	20	Техническое (робототехника, программирование)	1
70	20	Художественное (рисование, музыка)	2
71	20	Спортивное	3
72	20	Языковые кружки	4
73	20	Научные кружки	5
74	21	Утро (до 12:00)	1
75	21	День (12:00-16:00)	2
76	21	Вечер (после 16:00)	3
77	21	Выходные	4
\.


--
-- Data for Name: polls; Type: TABLE DATA; Schema: public; Owner: -
--

COPY "public"."polls" ("id", "title", "description", "is_active", "created_at", "ends_at", "city", "district") FROM stdin;
1	Благоустройство двора в Центральном районе	Уважаемые жители Центрального района! Выберите элементы благоустройства для вашего двора.	t	2026-03-12 13:04:04.929843+00	\N	Москва	Центральный
2	Праздничные мероприятия в Центральном районе	Помогите нам организовать интересные мероприятия для жителей Центрального района!	t	2026-03-15 13:04:04.929843+00	\N	Москва	Центральный
3	Транспорт и дороги в Северном районе	Ваше мнение важно для улучшения транспортной инфраструктуры Северного района!	t	2026-03-17 13:04:04.929843+00	\N	Москва	Северный
4	Благоустройство парков Северного района	Выберите, какие парки нуждаются в первоочередном благоустройстве.	f	2026-02-20 13:04:04.929843+00	2026-03-12 13:04:04.929843+00	Москва	Северный
5	Экология и озеленение Южного района	Помогите сделать наш район зелёнее и чище!	t	2026-03-19 13:04:04.929843+00	\N	Москва	Южный
6	Культурные мероприятия в Центральном районе	Какие культурные события вы хотели бы видеть в нашем районе?	t	2026-03-14 13:04:04.929843+00	\N	Санкт-Петербург	Центральный
7	Благоустройство набережных Приморского района	Финский залив - наша гордость! Как улучшить набережные?	t	2026-03-18 13:04:04.929843+00	\N	Санкт-Петербург	Приморский
8	Спортивная инфраструктура Ленинского района	Какие спортивные объекты нужны нашему району?	t	2026-03-16 13:04:04.929843+00	\N	Новосибирск	Ленинский
9	Дополнительное образование в Заельцовском районе	Какие кружки и секции нужны детям нашего района?	t	2026-03-20 13:04:04.929843+00	\N	Новосибирск	Заельцовский
\.


--
-- Data for Name: questions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY "public"."questions" ("id", "poll_id", "text", "question_type", "order") FROM stdin;
1	1	Какой элемент благоустройства для вас наиболее важен?	single	1
2	1	Какие дополнительные улучшения вы бы хотели видеть во дворе?	multiple	2
3	1	Есть ли у вас другие предложения по улучшению двора?	text	3
4	2	Какие праздничные мероприятия вы хотели бы посещать?	multiple	1
5	2	В какие дни вам удобнее посещать мероприятия?	single	2
6	2	Какие темы мастер-классов вам были бы интересны?	text	3
7	3	Какую проблему транспорта вы считаете наиболее острой?	single	1
8	3	Где необходимо установить дополнительные светофоры или знаки?	text	2
9	4	Какой парк нуждается в благоустройстве в первую очередь?	single	1
10	4	Какие элементы добавить в парки?	multiple	2
11	5	Где нужно больше зелёных насаждений?	multiple	1
12	5	Готовы ли вы участвовать в субботниках?	single	2
13	5	Ваши предложения по улучшению экологии	text	3
14	6	Какие мероприятия вам интересны?	multiple	1
15	6	Как часто вы посещаете культурные мероприятия?	single	2
16	7	Какую набережную благоустроить в первую очередь?	single	1
17	7	Что добавить на набережные?	multiple	2
18	8	Какой спортивный объект нужен в первую очередь?	single	1
19	8	Какими видами спорта хотели бы заниматься?	multiple	2
20	9	Какие направления вам интересны?	multiple	1
21	9	Удобное время для занятий	single	2
22	9	Ваши пожелания по дополнительному образованию	text	3
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY "public"."users" ("id", "email", "hashed_password", "full_name", "role", "is_active", "created_at", "city", "district") FROM stdin;
3	head_moscow_central@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Алексей Смирнов (Глава Центрального района Москвы)	district_head	t	2026-03-22 13:04:04.929843+00	Москва	Центральный
4	head_moscow_northern@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Елена Козлова (Глава Северного района Москвы)	district_head	t	2026-03-22 13:04:04.929843+00	Москва	Северный
5	head_moscow_southern@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Дмитрий Волков (Глава Южного района Москвы)	district_head	t	2026-03-22 13:04:04.929843+00	Москва	Южный
6	editor_moscow_central@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Мария Петрова (Редактор Центрального района)	editor	t	2026-03-22 13:04:04.929843+00	Москва	Центральный
7	editor_moscow_northern@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Игорь Новиков (Редактор Северного района)	editor	t	2026-03-22 13:04:04.929843+00	Москва	Северный
8	analyst_moscow_central@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Ольга Сидорова (Аналитик Центрального района)	analyst	t	2026-03-22 13:04:04.929843+00	Москва	Центральный
9	analyst_moscow_southern@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Сергей Кузнецов (Аналитик Южного района)	analyst	t	2026-03-22 13:04:04.929843+00	Москва	Южный
10	user_moscow_central_1@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Анна Иванова (Москва, Центральный)	user	t	2026-03-22 13:04:04.929843+00	Москва	Центральный
11	user_moscow_central_2@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Борис Соколов (Москва, Центральный)	user	t	2026-03-22 13:04:04.929843+00	Москва	Центральный
12	user_moscow_central_3@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Виктория Морозова (Москва, Центральный)	user	t	2026-03-22 13:04:04.929843+00	Москва	Центральный
13	user_moscow_northern_1@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Галина Федорова (Москва, Северный)	user	t	2026-03-22 13:04:04.929843+00	Москва	Северный
14	user_moscow_northern_2@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Денис Павлов (Москва, Северный)	user	t	2026-03-22 13:04:04.929843+00	Москва	Северный
15	user_moscow_southern_1@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Екатерина Белова (Москва, Южный)	user	t	2026-03-22 13:04:04.929843+00	Москва	Южный
16	user_moscow_southern_2@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Жанна Романова (Москва, Южный)	user	t	2026-03-22 13:04:04.929843+00	Москва	Южный
17	user_moscow_southern_3@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Захар Тарасов (Москва, Южный)	user	t	2026-03-22 13:04:04.929843+00	Москва	Южный
18	head_spb_central@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Николай Орлов (Глава Центрального района СПБ)	district_head	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Центральный
19	head_spb_primorsky@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Оксана Степанова (Глава Приморского района СПБ)	district_head	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Приморский
20	editor_spb_central@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Павел Жуков (Редактор Центрального района СПБ)	editor	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Центральный
21	editor_spb_primorsky@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Раиса Ковалева (Редактор Приморского района СПБ)	editor	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Приморский
22	analyst_spb_central@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Светлана Гусева (Аналитик Центрального района СПБ)	analyst	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Центральный
23	user_spb_central_1@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Тимофей Егоров (СПБ, Центральный)	user	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Центральный
24	user_spb_central_2@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Ульяна Никитина (СПБ, Центральный)	user	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Центральный
25	user_spb_central_3@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Фёдор Захаров (СПБ, Центральный)	user	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Центральный
26	user_spb_primorsky_1@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Христина Макарова (СПБ, Приморский)	user	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Приморский
27	user_spb_primorsky_2@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Цветана Львова (СПБ, Приморский)	user	t	2026-03-22 13:04:04.929843+00	Санкт-Петербург	Приморский
28	head_nsk_leninsky@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Артём Белов (Глава Ленинского района Новосибирска)	district_head	t	2026-03-22 13:04:04.929843+00	Новосибирск	Ленинский
29	head_nsk_zaeltsovsky@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Вероника Громова (Глава Заельцовского района Новосибирска)	district_head	t	2026-03-22 13:04:04.929843+00	Новосибирск	Заельцовский
30	editor_nsk_leninsky@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Григорий Соловьёв (Редактор Ленинского района Новосибирска)	editor	t	2026-03-22 13:04:04.929843+00	Новосибирск	Ленинский
31	analyst_nsk_zaeltsovsky@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Диана Калинина (Аналитик Заельцовского района Новосибирска)	analyst	t	2026-03-22 13:04:04.929843+00	Новосибирск	Заельцовский
32	user_nsk_leninsky_1@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Эдуард Титов (Новосибирск, Ленинский)	user	t	2026-03-22 13:04:04.929843+00	Новосибирск	Ленинский
33	user_nsk_leninsky_2@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Юлия Анисимова (Новосибирск, Ленинский)	user	t	2026-03-22 13:04:04.929843+00	Новосибирск	Ленинский
34	user_nsk_zaeltsovsky_1@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Ярослав Богданов (Новосибирск, Заельцовский)	user	t	2026-03-22 13:04:04.929843+00	Новосибирск	Заельцовский
35	user_nsk_zaeltsovsky_2@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Агата Виноградова (Новосибирск, Заельцовский)	user	t	2026-03-22 13:04:04.929843+00	Новосибирск	Заельцовский
36	user_nsk_zaeltsovsky_3@test.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Богдан Герасимов (Новосибирск, Заельцовский)	user	t	2026-03-22 13:04:04.929843+00	Новосибирск	Заельцовский
37	admin@mail.ru	$2b$12$wa0/9DNsecSVwZ2.JJbHlu6F9eF7ywXxaGtAVPzSPvZ4lVhtLsmwy	Главный администратор системы	admin	t	2026-03-22 13:04:04.929843+00	\N	\N
\.


--
-- Data for Name: votes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY "public"."votes" ("id", "question_id", "option_id", "text_answer", "user_id", "created_at") FROM stdin;
1	1	1	\N	10	2026-03-14 13:04:04.929843+00
2	2	6	\N	10	2026-03-14 13:04:04.929843+00
3	2	7	\N	10	2026-03-14 13:04:04.929843+00
4	3	\N	Хотелось бы больше зелени и цветов во дворе	10	2026-03-14 13:04:04.929843+00
5	1	2	\N	11	2026-03-15 13:04:04.929843+00
6	2	8	\N	11	2026-03-15 13:04:04.929843+00
7	2	9	\N	11	2026-03-15 13:04:04.929843+00
8	3	\N	Нужна хорошая спортивная площадка для детей	11	2026-03-15 13:04:04.929843+00
9	1	3	\N	12	2026-03-16 13:04:04.929843+00
10	2	10	\N	12	2026-03-16 13:04:04.929843+00
11	3	\N	Добавьте больше скамеек для пожилых людей	12	2026-03-16 13:04:04.929843+00
12	4	11	\N	10	2026-03-17 13:04:04.929843+00
13	4	12	\N	10	2026-03-17 13:04:04.929843+00
14	5	18	\N	10	2026-03-17 13:04:04.929843+00
15	6	\N	Было бы интересно посетить кулинарные мастер-классы	10	2026-03-17 13:04:04.929843+00
16	4	13	\N	11	2026-03-18 13:04:04.929843+00
17	4	14	\N	11	2026-03-18 13:04:04.929843+00
18	5	20	\N	11	2026-03-18 13:04:04.929843+00
19	6	\N	Танцевальные мастер-классы для всех возрастов	11	2026-03-18 13:04:04.929843+00
20	7	21	\N	13	2026-03-18 13:04:04.929843+00
21	8	\N	На перекрёстке улиц Лобненская и Енисейская нужен светофор	13	2026-03-18 13:04:04.929843+00
22	7	22	\N	14	2026-03-19 13:04:04.929843+00
23	8	\N	Ямы на Коровинском шоссе уже невозможно терпеть	14	2026-03-19 13:04:04.929843+00
24	9	26	\N	13	2026-02-25 13:04:04.929843+00
25	10	29	\N	13	2026-02-25 13:04:04.929843+00
26	10	31	\N	13	2026-02-25 13:04:04.929843+00
27	9	27	\N	14	2026-02-26 13:04:04.929843+00
28	10	30	\N	14	2026-02-26 13:04:04.929843+00
29	10	32	\N	14	2026-02-26 13:04:04.929843+00
30	11	33	\N	15	2026-03-20 13:04:04.929843+00
31	11	35	\N	15	2026-03-20 13:04:04.929843+00
32	12	37	\N	15	2026-03-20 13:04:04.929843+00
33	13	\N	Больше контейнеров для раздельного сбора мусора	15	2026-03-20 13:04:04.929843+00
34	11	34	\N	16	2026-03-20 13:04:04.929843+00
35	11	36	\N	16	2026-03-20 13:04:04.929843+00
36	12	38	\N	16	2026-03-20 13:04:04.929843+00
37	13	\N	Посадить больше деревьев вдоль дорог	16	2026-03-20 13:04:04.929843+00
38	11	33	\N	17	2026-03-21 13:04:04.929843+00
39	11	35	\N	17	2026-03-21 13:04:04.929843+00
40	12	39	\N	17	2026-03-21 13:04:04.929843+00
41	13	\N	Отличная инициатива! Поддерживаю озеленение района	17	2026-03-21 13:04:04.929843+00
42	14	41	\N	23	2026-03-16 13:04:04.929843+00
43	14	43	\N	23	2026-03-16 13:04:04.929843+00
44	15	47	\N	23	2026-03-16 13:04:04.929843+00
45	14	42	\N	24	2026-03-17 13:04:04.929843+00
46	14	45	\N	24	2026-03-17 13:04:04.929843+00
47	15	46	\N	24	2026-03-17 13:04:04.929843+00
48	14	44	\N	25	2026-03-18 13:04:04.929843+00
49	15	48	\N	25	2026-03-18 13:04:04.929843+00
50	16	50	\N	26	2026-03-19 13:04:04.929843+00
51	17	53	\N	26	2026-03-19 13:04:04.929843+00
52	17	54	\N	26	2026-03-19 13:04:04.929843+00
53	17	55	\N	26	2026-03-19 13:04:04.929843+00
54	16	51	\N	27	2026-03-20 13:04:04.929843+00
55	17	56	\N	27	2026-03-20 13:04:04.929843+00
56	17	57	\N	27	2026-03-20 13:04:04.929843+00
57	18	58	\N	32	2026-03-18 13:04:04.929843+00
58	19	63	\N	32	2026-03-18 13:04:04.929843+00
59	19	67	\N	32	2026-03-18 13:04:04.929843+00
60	18	59	\N	33	2026-03-19 13:04:04.929843+00
61	19	64	\N	33	2026-03-19 13:04:04.929843+00
62	19	66	\N	33	2026-03-19 13:04:04.929843+00
63	20	69	\N	34	2026-03-21 13:04:04.929843+00
64	20	70	\N	34	2026-03-21 13:04:04.929843+00
65	21	76	\N	34	2026-03-21 13:04:04.929843+00
66	22	\N	Хотелось бы больше кружков по программированию для детей	34	2026-03-21 13:04:04.929843+00
67	20	71	\N	35	2026-03-21 13:04:04.929843+00
68	20	73	\N	35	2026-03-21 13:04:04.929843+00
69	21	77	\N	35	2026-03-21 13:04:04.929843+00
70	22	\N	Отличная идея! Нужны ещё языковые кружки	35	2026-03-21 13:04:04.929843+00
71	20	69	\N	36	2026-03-22 01:04:04.929843+00
72	20	72	\N	36	2026-03-22 01:04:04.929843+00
73	21	76	\N	36	2026-03-22 01:04:04.929843+00
74	22	\N	Поддерживаю! Ещё нужны музыкальные кружки	36	2026-03-22 01:04:04.929843+00
76	20	69	\N	37	2026-07-26 11:01:54.405263+00
77	21	75	\N	37	2026-07-26 11:01:54.405263+00
78	22	\N	тест	37	2026-07-26 11:01:54.405263+00
79	18	61	\N	37	2026-07-26 11:09:56.968585+00
80	19	63	\N	37	2026-07-26 11:09:56.968585+00
81	19	68	\N	37	2026-07-26 11:09:56.968585+00
82	4	12	\N	37	2026-09-03 16:43:34.002183+00
83	4	14	\N	37	2026-09-03 16:43:34.002183+00
84	5	18	\N	37	2026-09-03 16:43:34.002183+00
85	6	\N	тест	37	2026-09-03 16:43:34.002183+00
\.


--
-- Name: options_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."options_id_seq"', 84, true);


--
-- Name: polls_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."polls_id_seq"', 11, true);


--
-- Name: questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."questions_id_seq"', 24, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."users_id_seq"', 41, true);


--
-- Name: votes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('"public"."votes_id_seq"', 85, true);


--
-- Name: options options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."options"
    ADD CONSTRAINT "options_pkey" PRIMARY KEY ("id");


--
-- Name: polls polls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."polls"
    ADD CONSTRAINT "polls_pkey" PRIMARY KEY ("id");


--
-- Name: questions questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."questions"
    ADD CONSTRAINT "questions_pkey" PRIMARY KEY ("id");


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_email_key" UNIQUE ("email");


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_pkey" PRIMARY KEY ("id");


--
-- Name: votes votes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_pkey" PRIMARY KEY ("id");


--
-- Name: ix_options_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ix_options_id" ON "public"."options" USING "btree" ("id");


--
-- Name: ix_polls_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ix_polls_id" ON "public"."polls" USING "btree" ("id");


--
-- Name: ix_questions_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ix_questions_id" ON "public"."questions" USING "btree" ("id");


--
-- Name: ix_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ix_users_email" ON "public"."users" USING "btree" ("email");


--
-- Name: ix_users_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ix_users_id" ON "public"."users" USING "btree" ("id");


--
-- Name: ix_votes_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ix_votes_id" ON "public"."votes" USING "btree" ("id");


--
-- Name: options options_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."options"
    ADD CONSTRAINT "options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE CASCADE;


--
-- Name: questions questions_poll_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."questions"
    ADD CONSTRAINT "questions_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "public"."polls"("id") ON DELETE CASCADE;


--
-- Name: votes votes_option_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "public"."options"("id") ON DELETE CASCADE;


--
-- Name: votes votes_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE CASCADE;


--
-- Name: votes votes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY "public"."votes"
    ADD CONSTRAINT "votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict Q6S0gZoP2ChEA2f0018XlfHfKUXLLCscGbt3ANh485skX1ijmkIToTQNiGdwd7r

