
CREATE TABLE IF NOT EXISTS USER_TABLE
(
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    role VARCHAR(100) NOT NULL

);

CREATE TABLE IF NOT EXISTS CUSTOMER_ORDER
(
    order_id INTEGER PRIMARY KEY AUTOINCREMENT,
    food_id INT NOT NULL,
    FOREIGN KEY (food_id) REFERENCES FOOD_ITEM(food_id)
    -- we dont want to remove food items if food items are deleted
    quantity INT NOT NULL,
    user_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES USER_TABLE(user_id) ON DELETE CASCADE 
    order_time DATETIME NOT NULL,
    status VARCHAR(100) NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,  
);

CREATE TABLE IF NOT EXISTS FOOD_ITEM -- menu items
(
    food_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    is_available INT NOT NULL

);

CREATE TABLE IF NOT EXISTS ITEM -- inventory items 
(
    item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name VARCHAR(100) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,

    total_price DECIMAL(10,2)
        GENERATED ALWAYS AS (quantity * unit_price) STORED

);