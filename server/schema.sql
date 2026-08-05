CREATE TABLE IF NOT EXISTS CUSTOMER_ORDER
(
    order_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INT NOT NULL,
    order_time DATETIME NOT NULL,
    status INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,

    FOREIGN KEY (user_id) REFERENCES USER_TABLE(user_id)
);

CREATE TABLE IF NOT EXISTS CANTEEN
(
    canteen_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    image_url VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS USER_TABLE
(
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    role VARCHAR(100) NOT NULL,
    canteen_id INT,
    order_id INT,

    FOREIGN KEY (canteen_id) REFERENCES CANTEEN(canteen_id),
    FOREIGN KEY (order_id) REFERENCES CUSTOMER_ORDER(order_id)
);

CREATE TABLE IF NOT EXISTS WEEKLY_SCHEDULE
(
    weekday INT NOT NULL,
    open_time TIME NOT NULL,
    close_time TIME NOT NULL,
    canteen_id INT NOT NULL,

    PRIMARY KEY (weekday, canteen_id),
    FOREIGN KEY (canteen_id) REFERENCES CANTEEN(canteen_id)
);

CREATE TABLE IF NOT EXISTS FOOD_ITEM
(
    food_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    is_available INT NOT NULL,
    canteen_id INT,

    FOREIGN KEY (canteen_id) REFERENCES CANTEEN(canteen_id)
);

CREATE TABLE IF NOT EXISTS ITEM
(
    item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name VARCHAR(100) NOT NULL,
    quantity INT NOT NULL,
    unit VARCHAR(20) NOT NULL,
    reorder_level INT NOT NULL,
    canteen_id INT,

    FOREIGN KEY (canteen_id) REFERENCES CANTEEN(canteen_id)
);

CREATE TABLE IF NOT EXISTS ORDER_ITEM
(
    order_id INT NOT NULL,
    food_id INT NOT NULL,
    quantity INT NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,

    PRIMARY KEY (order_id, food_id),
    FOREIGN KEY (order_id) REFERENCES CUSTOMER_ORDER(order_id),
    FOREIGN KEY (food_id) REFERENCES FOOD_ITEM(food_id)
);