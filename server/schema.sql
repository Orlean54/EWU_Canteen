CREATE TABLE ORDER
(
  order_id INT NOT NULL,
  order_time INT NOT NULL,
  status INT NOT NULL,
  total_amount INT NOT NULL,
  PRIMARY KEY (order_id)
);

CREATE TABLE CANTEEN
(
  canteen_id INT NOT NULL,
  name INT NOT NULL,
  image_url INT NOT NULL,
  order_id INT NOT NULL,
  PRIMARY KEY (canteen_id),
  FOREIGN KEY (order_id) REFERENCES ORDER(order_id),
  UNIQUE (name)
);

CREATE TABLE USER
(
  user_id INT NOT NULL,
  name INT NOT NULL,
  email INT NOT NULL,
  password INT NOT NULL,
  role INT NOT NULL,
  canteen_id INT NOT NULL,
  order_id INT NOT NULL,
  PRIMARY KEY (user_id),
  FOREIGN KEY (canteen_id) REFERENCES CANTEEN(canteen_id),
  FOREIGN KEY (order_id) REFERENCES ORDER(order_id),
  UNIQUE (email)
);

CREATE TABLE WEEKLY_SCHEDULE
(
  weekday INT NOT NULL,
  open_time INT NOT NULL,
  close_time INT NOT NULL,
  canteen_id INT NOT NULL,
  PRIMARY KEY (weekday, canteen_id),
  FOREIGN KEY (canteen_id) REFERENCES CANTEEN(canteen_id)
);

CREATE TABLE FOOD_ITEM
(
  food_id INT NOT NULL,
  name INT NOT NULL,
  category INT NOT NULL,
  price INT NOT NULL,
  is_available INT NOT NULL,
  canteen_id INT NOT NULL,
  PRIMARY KEY (food_id),
  FOREIGN KEY (canteen_id) REFERENCES CANTEEN(canteen_id)
);

CREATE TABLE ITEM
(
  item_id INT NOT NULL,
  item_name INT NOT NULL,
  quantity INT NOT NULL,
  unit INT NOT NULL,
  reorder_level INT NOT NULL,
  canteen_id INT NOT NULL,
  PRIMARY KEY (item_id),
  FOREIGN KEY (canteen_id) REFERENCES CANTEEN(canteen_id)
);

CREATE TABLE ORDER_ITEM
(
  quantity INT NOT NULL,
  subtotal INT NOT NULL,
  order_id INT NOT NULL,
  food_id INT NOT NULL,
  PRIMARY KEY (quantity, order_id),
  FOREIGN KEY (order_id) REFERENCES ORDER(order_id),
  FOREIGN KEY (food_id) REFERENCES FOOD_ITEM(food_id)
);

CREATE TABLE USER_PHONE
(
  phone INT NOT NULL,
  user_id INT NOT NULL,
  PRIMARY KEY (phone, user_id),
  FOREIGN KEY (user_id) REFERENCES USER(user_id)
);