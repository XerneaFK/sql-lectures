-- =====================================================================
--  Учебная база для блока лекций «Запрос SELECT»
--  MySQL 8 / Docker / phpMyAdmin
--
--  Импорт через phpMyAdmin:  Импорт -> Обзор -> shop_lessons.sql -> Вперёд
--  Импорт через консоль:     mysql -u root -p < shop_lessons.sql
--
--  Даты заказов и регистраций заданы ОТНОСИТЕЛЬНО текущего момента,
--  поэтому запросы «за последние 30 дней» работают в любой день.
-- =====================================================================

DROP DATABASE IF EXISTS shop_lessons;
CREATE DATABASE shop_lessons
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_0900_ai_ci;
USE shop_lessons;

-- ---------------------------------------------------------------------
-- Категории товаров
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    id     INT AUTO_INCREMENT PRIMARY KEY,
    title  VARCHAR(60)  NOT NULL,
    slug   VARCHAR(60)  NOT NULL UNIQUE
) ENGINE = InnoDB;

INSERT INTO categories (id, title, slug) VALUES
(1, 'Ноутбуки',    'laptops'),
(2, 'Смартфоны',   'phones'),
(3, 'Наушники',    'headphones'),
(4, 'Мониторы',    'monitors'),
(5, 'Клавиатуры',  'keyboards'),
(6, 'Аксессуары',  'accessories'),
(7, 'Планшеты',    'tablets');   -- категория намеренно без товаров

-- ---------------------------------------------------------------------
-- Покупатели
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    full_name   VARCHAR(120) NOT NULL,        -- «Фамилия Имя Отчество»
    email       VARCHAR(120) NOT NULL UNIQUE,
    city        VARCHAR(60)      NULL,        -- бывает NULL
    birth_date  DATE             NULL,
    phone       VARCHAR(30)      NULL,        -- намеренно в разных форматах
    is_active   TINYINT(1)   NOT NULL DEFAULT 1,
    created_at  DATETIME     NOT NULL
) ENGINE = InnoDB;

INSERT INTO users (id, full_name, email, city, birth_date, phone, is_active, created_at) VALUES
(1,  'Иванов Пётр Сергеевич',     'ivanov.petr@mail.ru',      'Абакан',     '2005-03-14', '+7 (390) 222-11-45', 1, NOW() - INTERVAL 700 DAY),
(2,  'Петрова Анна Ивановна',     'a.petrova@gmail.com',      'Абакан',     '2004-11-02', '89131234567',        1, NOW() - INTERVAL 695 DAY),
(3,  'Сидоров Илья Олегович',     'ilya_sidorov@yandex.ru',   'Черногорск', '2006-07-21', NULL,                 1, NOW() - INTERVAL 680 DAY),
(4,  'Кузнецова Мария Павловна',  'kuznetsova@mail.ru',       'Минусинск',  '2003-05-09', '+7 923 445-66-77',   1, NOW() - INTERVAL 660 DAY),
(5,  'Смирнов Артём Денисович',   'artem.smirnov@list.ru',    NULL,         '2005-12-30', '89029876543',        0, NOW() - INTERVAL 640 DAY),
(6,  'Волкова Ольга Андреевна',   'o.volkova@gmail.com',      'Красноярск', '1998-04-17', '+7 (391) 200-30-40', 1, NOW() - INTERVAL 620 DAY),
(7,  'Морозов Никита Львович',    'nikita-morozov@mail.ru',   'Абакан',     '2001-09-08', NULL,                 1, NOW() - INTERVAL 600 DAY),
(8,  'Новикова Дарья Романовна',  'darya.novikova@yandex.ru', 'Саяногорск', '2000-01-25', '89831112233',        1, NOW() - INTERVAL 580 DAY),
(9,  'Фёдоров Егор Максимович',   'egor.fedorov@mail.ru',     'Черногорск', '2007-02-11', '+7 913 500-10-20',   1, NOW() - INTERVAL 560 DAY),
(10, 'Егорова Полина Сергеевна',  'polina@shop-test.local',   'Абакан',     '1995-08-03', '89135554433',        0, NOW() - INTERVAL 540 DAY),
(11, 'Тарасов Влад Игоревич',     'v.tarasov@gmail.com',      'Минусинск',  '2002-10-19', NULL,                 1, NOW() - INTERVAL 500 DAY),
(12, 'Белова Ксения Юрьевна',     'ksenia.belova@mail.ru',    'Абакан',     '2006-06-06', '+7 (390) 233-44-55', 1, NOW() - INTERVAL 470 DAY),
(13, 'Орлов Данил Витальевич',    'orlov.danil@list.ru',      'Красноярск', '1999-03-28', '89232223344',        1, NOW() - INTERVAL 440 DAY),
(14, 'Лебедева Алиса Тимуровна',  'alisa.lebedeva@yandex.ru', 'Саяногорск', '2004-12-12', '+7 983 777-88-99',   1, NOW() - INTERVAL 400 DAY),
(15, 'Ким Артур Валерьевич',      'a.kim@gmail.com',          'Абакан',     '2007-05-19', '+7 (390) 244-55-66', 1, NOW() - INTERVAL  40 DAY),
(16, 'Зотова Милана Игоревна',    'zotova.milana@mail.ru',    'Минусинск',  '2006-09-27', NULL,                 1, NOW() - INTERVAL  15 DAY);

-- ---------------------------------------------------------------------
-- Сотрудники магазина (нужны для JOIN «таблица сама с собой»)
-- ---------------------------------------------------------------------
CREATE TABLE staff (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    full_name  VARCHAR(120)   NOT NULL,
    position   VARCHAR(60)    NOT NULL,
    chief_id   INT                NULL,   -- ссылка на этого же сотрудника-начальника
    salary     DECIMAL(10,2)  NOT NULL,
    hired_at   DATE           NOT NULL,
    CONSTRAINT fk_staff_chief FOREIGN KEY (chief_id) REFERENCES staff (id)
) ENGINE = InnoDB;

INSERT INTO staff (id, full_name, position, chief_id, salary, hired_at) VALUES
(1, 'Громов Сергей Петрович',    'Директор',                   NULL, 180000.00, '2019-02-01'),
(2, 'Крылова Инна Викторовна',   'Руководитель отдела продаж',    1, 120000.00, '2019-06-15'),
(3, 'Демин Олег Иванович',       'Руководитель склада',           1, 105000.00, '2020-03-10'),
(4, 'Зайцев Роман Андреевич',    'Менеджер по продажам',          2,  65000.00, '2021-04-05'),
(5, 'Соколова Вера Ильинична',   'Менеджер по продажам',          2,  68000.00, '2021-09-20'),
(6, 'Гусев Артур Маратович',     'Кладовщик',                     3,  48000.00, '2022-01-17'),
(7, 'Панова Лидия Олеговна',     'Кладовщик',                     3,  46500.00, '2022-11-08'),
(8, 'Рыков Матвей Сергеевич',    'Стажёр',                        4,  25000.00, '2024-09-02');

-- ---------------------------------------------------------------------
-- Товары
-- ---------------------------------------------------------------------
CREATE TABLE products (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    category_id  INT           NOT NULL,
    title        VARCHAR(120)  NOT NULL,
    sku          VARCHAR(20)   NOT NULL UNIQUE,   -- код вида 'NB-LUM-0013'
    price        DECIMAL(10,2) NOT NULL,
    stock        INT           NOT NULL DEFAULT 0,
    description  TEXT              NULL,          -- бывает NULL
    attrs        JSON              NULL,          -- характеристики
    created_at   DATETIME      NOT NULL,
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id)
) ENGINE = InnoDB;

INSERT INTO products (id, category_id, title, sku, price, stock, description, attrs, created_at) VALUES
(1,  1, 'Ноутбук Lumen Air 13',      'NB-LUM-0013',  54990.00,   7, 'Лёгкий ультрабук для учёбы',       '{"ram": 16, "ssd": 512, "color": "серый",  "tags": ["ультрабук", "лёгкий"]}',  NOW() - INTERVAL 720 DAY),
(2,  1, 'Ноутбук Lumen Pro 15',      'NB-LUM-0015',  89990.00,   3, 'Рабочая машина для разработки',    '{"ram": 32, "ssd": 1024, "color": "чёрный", "tags": ["мощный"]}',              NOW() - INTERVAL 700 DAY),
(3,  1, 'Ноутбук Titan Game 17',     'NB-TIT-0017', 134500.00,   0, NULL,                               '{"ram": 32, "ssd": 2048, "color": "чёрный", "tags": ["игровой", "тяжёлый"]}',  NOW() - INTERVAL 640 DAY),
(4,  1, 'Ноутбук Nord Book 14',      'NB-NOR-0014',  42300.00,   6, 'Бюджетный вариант',                '{"ram": 8,  "ssd": 256,  "color": "белый",  "tags": ["бюджет"]}',              NOW() - INTERVAL 610 DAY),
(5,  2, 'Смартфон Aster 5',          'PH-AST-0005',  27990.00,  15, 'Народный выбор',                   '{"ram": 8,  "rom": 128, "color": "синий",  "tags": ["хит"]}',                  NOW() - INTERVAL 690 DAY),
(6,  2, 'Смартфон Aster 5 Pro',      'PH-AST-0105',  38990.00,   9, 'Улучшенная камера',                '{"ram": 12, "rom": 256, "color": "синий",  "tags": ["хит", "камера"]}',        NOW() - INTERVAL 660 DAY),
(7,  2, 'Смартфон Bolt Mini',        'PH-BOL-0002',  15490.00,  24, 'Компактный и недорогой',           '{"ram": 4,  "rom": 64,  "color": "красный","tags": ["бюджет", "компакт"]}',    NOW() - INTERVAL 600 DAY),
(8,  2, 'Смартфон Vega Max',         'PH-VEG-0009',  61200.00,   4, NULL,                               '{"ram": 16, "rom": 512, "color": "чёрный", "tags": ["флагман"]}',              NOW() - INTERVAL 500 DAY),
(9,  3, 'Наушники Echo Bud',         'HP-ECH-0001',   3490.00,  40, 'Простые беспроводные вкладыши',    '{"type": "вкладыши", "wireless": true,  "tags": ["хит"]}',                    NOW() - INTERVAL 730 DAY),
(10, 3, 'Наушники Echo Studio',      'HP-ECH-0020',  12990.00,  11, 'С активным шумоподавлением',       '{"type": "накладные", "wireless": true,  "anc": true, "tags": ["тишина"]}',   NOW() - INTERVAL 560 DAY),
(11, 3, 'Наушники Sonic Over 700',   'HP-SON-0700',  18750.00,   6, 'Для длительного прослушивания',    '{"type": "накладные", "wireless": false, "tags": ["студия"]}',                NOW() - INTERVAL 460 DAY),
(12, 4, 'Монитор Vista 24 FHD',      'MN-VIS-0024',  14900.00,  12, 'Базовый офисный монитор',          '{"diag": 24, "hz": 75,  "res": "1920x1080"}',                                 NOW() - INTERVAL 700 DAY),
(13, 4, 'Монитор Vista 27 QHD',      'MN-VIS-0027',  23400.00,   8, 'Оптимум для работы и игр',         '{"diag": 27, "hz": 165, "res": "2560x1440", "tags": ["игровой"]}',            NOW() - INTERVAL 520 DAY),
(14, 4, 'Монитор Panorama 34 UWQHD', 'MN-PAN-0034',  57800.00,   0, 'Широкий, для монтажа',             '{"diag": 34, "hz": 144, "res": "3440x1440", "tags": ["ультраширокий"]}',      NOW() - INTERVAL 420 DAY),
(15, 5, 'Клавиатура Klick 87',       'KB-KLI-0087',   4990.00,  30, 'Механика без цифрового блока',     '{"switches": "красные", "rgb": false, "tags": ["компакт"]}',                  NOW() - INTERVAL 640 DAY),
(16, 5, 'Клавиатура Klick 104 RGB',  'KB-KLI-0104',   6750.00,  18, 'Полный размер с подсветкой',       '{"switches": "синие",   "rgb": true,  "tags": ["игровой"]}',                  NOW() - INTERVAL 560 DAY),
(17, 5, 'Клавиатура Silent Touch',   'KB-SIL-0001',   3200.00,  12, 'Тихие мембранные клавиши',         '{"switches": "мембрана","rgb": false, "tags": ["тишина", "офис"]}',           NOW() - INTERVAL 380 DAY),
(18, 6, 'Мышь Glide 200',            'AC-GLI-0200',   1890.00,  55, 'Универсальная мышь',               '{"dpi": 3200, "wireless": true,  "tags": ["хит"]}',                           NOW() - INTERVAL 730 DAY),
(19, 6, 'Коврик Desk XL',            'AC-DSK-0001',    990.00,  70, NULL,                               '{"size": "900x400", "tags": ["стол"]}',                                       NOW() - INTERVAL 620 DAY),
(20, 6, 'Кабель USB-C 2 м',          'AC-USB-0002',    650.00, 120, 'Зарядка и передача данных',        '{"length_m": 2, "tags": ["расходник"]}',                                      NOW() - INTERVAL 300 DAY);

-- ---------------------------------------------------------------------
-- Заказы
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT           NOT NULL,
    status      ENUM('new', 'paid', 'shipped', 'done', 'cancelled') NOT NULL DEFAULT 'new',
    total       DECIMAL(10,2) NOT NULL,
    comment     VARCHAR(255)      NULL,     -- бывает NULL
    created_at  DATETIME      NOT NULL,
    paid_at     DATETIME          NULL,     -- NULL, если не оплачен
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE = InnoDB;

-- Покупатели 5 и 10 намеренно оставлены без заказов
-- В старых заказах цены ниже текущих: товары с тех пор подорожали
INSERT INTO orders (id, user_id, status, total, comment, created_at, paid_at) VALUES
(1,   1, 'done',        7870.00, NULL,                          NOW() - INTERVAL 640 DAY, NOW() - INTERVAL 640 DAY + INTERVAL 6 MINUTE),
(2,   2, 'done',       49990.00, 'Подарок на день рождения',    NOW() - INTERVAL 632 DAY, NOW() - INTERVAL 632 DAY + INTERVAL 4 MINUTE),
(3,   1, 'cancelled',  14900.00, 'Передумал',                   NOW() - INTERVAL 615 DAY, NULL),
(4,   4, 'done',       31480.00, NULL,                          NOW() - INTERVAL 600 DAY, NOW() - INTERVAL 600 DAY + INTERVAL 5 MINUTE),
(5,   6, 'shipped',    96870.00, 'Позвонить перед доставкой',   NOW() - INTERVAL 585 DAY, NOW() - INTERVAL 585 DAY + INTERVAL 5 MINUTE),
(6,   3, 'new',         1980.00, NULL,                          NOW() - INTERVAL 570 DAY, NULL),
(7,   7, 'done',       43800.00, NULL,                          NOW() - INTERVAL 550 DAY, NOW() - INTERVAL 550 DAY + INTERVAL 5 MINUTE),
(8,   8, 'done',       16790.00, NULL,                          NOW() - INTERVAL 528 DAY, NOW() - INTERVAL 528 DAY + INTERVAL 5 MINUTE),
(9,   2, 'paid',       12990.00, NULL,                          NOW() - INTERVAL 512 DAY, NOW() - INTERVAL 512 DAY + INTERVAL 3 MINUTE),
(10,  9, 'done',       10530.00, 'Оставить у консьержа',        NOW() - INTERVAL 496 DAY, NOW() - INTERVAL 496 DAY + INTERVAL 7 MINUTE),
(11,  6, 'done',       57900.00, NULL,                          NOW() - INTERVAL 478 DAY, NOW() - INTERVAL 478 DAY + INTERVAL 5 MINUTE),
(12, 11, 'cancelled', 134500.00, 'Не одобрили рассрочку',       NOW() - INTERVAL 455 DAY, NULL),
(13, 12, 'done',       11460.00, NULL,                          NOW() - INTERVAL 430 DAY, NOW() - INTERVAL 430 DAY + INTERVAL 5 MINUTE),
(14, 13, 'shipped',    58450.00, 'Доставка после 18:00',        NOW() - INTERVAL 405 DAY, NOW() - INTERVAL 405 DAY + INTERVAL 5 MINUTE),
(15, 14, 'done',       54740.00, NULL,                          NOW() - INTERVAL 380 DAY, NOW() - INTERVAL 380 DAY + INTERVAL 5 MINUTE),
(16,  1, 'done',        4990.00, NULL,                          NOW() - INTERVAL 355 DAY, NOW() - INTERVAL 355 DAY + INTERVAL 5 MINUTE),
(17,  4, 'new',        16790.00, NULL,                          NOW() - INTERVAL 330 DAY, NULL),
(18,  8, 'done',       55980.00, 'Нужен чек для бухгалтерии',   NOW() - INTERVAL 300 DAY, NOW() - INTERVAL 300 DAY + INTERVAL 5 MINUTE),
(19,  7, 'paid',       27930.00, NULL,                          NOW() - INTERVAL 270 DAY, NOW() - INTERVAL 270 DAY + INTERVAL 2 MINUTE),
(20, 12, 'done',        6750.00, NULL,                          NOW() - INTERVAL 230 DAY, NOW() - INTERVAL 230 DAY + INTERVAL 5 MINUTE),
(21, 13, 'done',       58480.00, NULL,                          NOW() - INTERVAL 180 DAY, NOW() - INTERVAL 180 DAY + INTERVAL 5 MINUTE),
(22,  3, 'new',         3530.00, NULL,                          NOW() - INTERVAL 120 DAY, NULL),
(23,  1, 'paid',       12990.00, NULL,                          NOW() - INTERVAL  25 DAY, NOW() - INTERVAL  25 DAY + INTERVAL 3 MINUTE),
(24,  9, 'new',         4770.00, 'Спросить про самовывоз',      NOW() - INTERVAL  12 DAY, NULL),
(25, 14, 'done',       23400.00, NULL,                          NOW() - INTERVAL   3 DAY, NOW() - INTERVAL   3 DAY + INTERVAL 5 MINUTE),
(26, 15, 'done',       15490.00, NULL,                          NOW() - INTERVAL  38 DAY, NOW() - INTERVAL  38 DAY + INTERVAL 5 MINUTE),
(27, 16, 'new',         6750.00, NULL,                          NOW() - INTERVAL   9 DAY, NULL);

-- ---------------------------------------------------------------------
-- Позиции заказов
-- ---------------------------------------------------------------------
CREATE TABLE order_items (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    order_id    INT           NOT NULL,
    product_id  INT           NOT NULL,
    qty         INT           NOT NULL,
    price       DECIMAL(10,2) NOT NULL,   -- цена на момент покупки
    CONSTRAINT fk_items_order   FOREIGN KEY (order_id)   REFERENCES orders (id),
    CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE = InnoDB;

INSERT INTO order_items (order_id, product_id, qty, price) VALUES
( 1,  9, 2,   2990.00), ( 1, 18, 1,   1890.00),
( 2,  1, 1,  49990.00),
( 3, 12, 1,  14900.00),
( 4,  5, 1,  27990.00), ( 4,  9, 1,   3490.00),
( 5,  2, 1,  89990.00), ( 5, 15, 1,   4990.00), ( 5, 18, 1, 1890.00),
( 6, 19, 2,    990.00),
( 7, 13, 2,  21900.00),
( 8,  7, 1,  15490.00), ( 8, 20, 2,    650.00),
( 9, 10, 1,  12990.00),
(10, 16, 1,   6750.00), (10, 18, 2,   1890.00),
(11,  8, 1,  57900.00),
(12,  3, 1, 134500.00),
(13,  9, 3,   3490.00), (13, 19, 1,    990.00),
(14, 14, 1,  57800.00), (14, 20, 1,    650.00),
(15,  6, 1,  35990.00), (15, 11, 1,  18750.00),
(16, 15, 1,   4990.00),
(17, 12, 1,  14900.00), (17, 18, 1,   1890.00),
(18,  5, 2,  27990.00),
(19, 10, 2,  12990.00), (19, 20, 3,    650.00),
(20, 16, 1,   6750.00),
(21,  1, 1,  54990.00), (21,  9, 1,   3490.00),
(22, 18, 1,   1890.00), (22, 19, 1,    990.00), (22, 20, 1, 650.00),
(23, 10, 1,  12990.00),
(24, 18, 2,   1890.00), (24, 19, 1,    990.00),
(25, 13, 1,  23400.00),
(26,  7, 1,  15490.00),
(27, 16, 1,   6750.00);

-- ---------------------------------------------------------------------
-- Проверка: сколько строк получилось
-- ---------------------------------------------------------------------
SELECT 'categories'  AS table_name, COUNT(*) AS rows_count FROM categories
UNION ALL SELECT 'users',       COUNT(*) FROM users
UNION ALL SELECT 'staff',       COUNT(*) FROM staff
UNION ALL SELECT 'products',    COUNT(*) FROM products
UNION ALL SELECT 'orders',      COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items;
