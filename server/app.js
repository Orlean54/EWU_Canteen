const express = require('express');
const path = require('path');
const { engine } = require('express-handlebars');
const db = require('./database');
const session = require('express-session')
const app = express();


app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.engine('handlebars', engine({
    helpers: {
        eq: (a, b) => a === b
    }
}));

app.set("views", path.join(__dirname, "views"));
app.set('view engine', 'handlebars');



app.use(session({
    secret: "mysecretkey",
    resave: false,
    saveUninitialized: false
}));

app.use((req, res, next) => {
    res.locals.user = req.session.user;
    next();
});

function checkAdmin() {
    return !!db.prepare(
        "SELECT user_id FROM USER_TABLE WHERE role = 'admin' LIMIT 1"
    ).get();
}

function requireRole(...roles) {
    return (req, res, next) => {

        if (!req.session.user) {
            return res.redirect("/");
        }

        if (!roles.includes(req.session.user.role)) {
            return res.send("Access denied.");
        }

        next();
    };
}
app.use((req, res, next) => {
    if (!checkAdmin() &&
        req.path !== "/setup" &&            //prevents infinite return loops
        req.path !== "/setup/create") {
        return res.redirect("/setup");
    }

    next();
});


app.get("/setup", (req, res) => {
    res.render("setup");
});

app.post("/setup/create", (req, res) => {

    const { name, email, password } = req.body;
 
                                        //CREATION OF ADMIN USER IF NOT AVAILABLE 
    db.prepare(`
        INSERT INTO USER_TABLE                  
        (name, email, password, role)
        VALUES (?, ?, ?, ?)
    `).run(name, email, password, "admin");

    res.redirect("/");
});


function requireLogin(req, res, next) {

    if (!req.session.user) {
        return res.redirect("/");
    }

    next();
}

app.get("/", (req, res) => {
    res.render("login");
});

app.post("/login", (req, res) => {

    const { email, password } = req.body;
    console.log(req.body)

    const user = db.prepare(`
        SELECT *
        FROM USER_TABLE
        WHERE email = ? AND password = ?
    `).get(email, password);

    if (!user) {
        return res.send("Invalid email or password.");
    }

    req.session.user = user;
    switch (user.role) {

        case "admin":
            return res.redirect("/admin/users");

        case "manager":
            return res.redirect("/manager");

        case "employee":
            return res.redirect("/employee");

        case "student":
            return res.redirect("/canteen");

        default:
            return res.send("Unknown role.");
    }

});

app.get("/logout", (req, res) => {

    req.session.destroy(() => {
        res.redirect("/");
    });

});

//=============================ADMIN ROUTES=============================

app.get("/admin/users", requireRole("admin"), (req, res) => {

    const users = db.prepare(`
        SELECT *
        FROM USER_TABLE
        WHERE role != 'admin'
        ORDER BY user_id
    `).all();

    res.render("admin-users", {
        users
    });

});

app.post("/admin/users/add", requireRole("admin"), (req, res) => {

    const { name, email, password, role } = req.body;

    db.prepare(`
        INSERT INTO USER_TABLE
        (name, email, password, role)
        VALUES (?, ?, ?, ?)
    `).run(name, email, password, role);

    res.redirect("/admin/users");

});

app.post("/admin/users/delete", requireRole("admin"), (req, res) => {

    const { user_id } = req.body;

    db.prepare(`
        DELETE FROM USER_TABLE
        WHERE user_id = ?
    `).run(user_id);

    res.redirect("/admin/users");

});



//=============================MANAGER ROUTES=============================

app.get("/manager", requireRole("manager"), (req, res) => {
    res.render("manager")
})

app.get("/manager/food", requireRole("manager"), (req, res) => {

    const food = db.prepare(`
        SELECT *
        FROM FOOD_ITEM
        ORDER BY food_id
    `).all();

    res.render("manager-food", {
        food
    });

});

app.post("/manager/food/add", requireRole("manager"), (req, res) => {

    const { name, category, price } = req.body;

    db.prepare(`
        INSERT INTO FOOD_ITEM
        (name, category, price, is_available)
        VALUES (?, ?, ?, 1)
    `).run(name, category, price);

    res.redirect("/manager/food");

});


app.post("/manager/food/delete", requireRole("manager"), (req, res) => {

    const { food_id } = req.body;

    db.prepare(`
        DELETE FROM FOOD_ITEM
        WHERE food_id = ?
    `).run(food_id);

    res.redirect("/manager/food");

});


app.get("/manager/employees", requireRole("manager"), (req, res) => {

    const employees = db.prepare(`
        SELECT *
        FROM USER_TABLE
        WHERE role = 'employee'
        ORDER BY user_id
    `).all();

    res.render("manager-employees", {
        employees
    });

});


app.post("/manager/employees/add", requireRole("manager"), (req, res) => {

    const { name, email, password } = req.body;

    db.prepare(`
        INSERT INTO USER_TABLE
        (name, email, password, role)
        VALUES (?, ?, ?, 'employee')
    `).run(name, email, password);

    res.redirect("/manager/employees");

});

app.post("/manager/employees/delete", requireRole("manager"), (req, res) => {

    const { user_id } = req.body;

    db.prepare(`
        DELETE FROM USER_TABLE
        WHERE user_id = ?
          AND role = 'employee'
    `).run(user_id);

    res.redirect("/manager/employees");

});





//=============================EMPLOYEE ROUTES=============================

app.get("/employee", requireRole("employee"), (req, res) => {
    res.render("employee")
})

app.get("/employee/orders", requireRole("employee"), (req, res) => {

    const orders = db.prepare(`
        SELECT *
        FROM CUSTOMER_ORDER
        WHERE status = 'cooking'
        ORDER BY order_time
    `).all();

    res.render("employee-orders", {
        orders
    });

});


app.post("/employee/orders/complete", requireRole("employee"), (req, res) => {

    const { order_id } = req.body;

    db.prepare(`
        UPDATE CUSTOMER_ORDER
        SET status = 'done'
        WHERE order_id = ?
    `).run(order_id);

    res.redirect("/employee/orders");

});


//==============================STUDENT ROUTES=============================

app.get("/canteen", requireRole("student"), (req, res) => {

    const food = db.prepare(`
        SELECT *
        FROM FOOD_ITEM
        WHERE is_available = 1
        ORDER BY name
    `).all();

    res.render("canteen", {
        food
    });

});

app.post("/order/create", requireRole("student"), (req, res) => {

    const { food_id, quantity } = req.body;

    // Get the food
    const food = db.prepare(`
        SELECT *
        FROM FOOD_ITEM
        WHERE food_id = ?
    `).get(food_id);

    const total = food.price * quantity;

    // Create the order
    const result = db.prepare(`
        INSERT INTO CUSTOMER_ORDER
        (user_id, order_time, status, total_amount)
        VALUES (?, datetime('now'), 'cooking', ?)
    `).run(req.session.user.user_id, total);

    // Get the new order ID
    const order_id = result.lastInsertRowid;

    // Add the ordered item
    db.prepare(`
        INSERT INTO ORDER_ITEM
        (order_id, food_id, quantity, subtotal)
        VALUES (?, ?, ?, ?)
    `).run(
        order_id,
        food_id,
        quantity,
        total
    );

    res.redirect("/canteen");

});


//=================================MIXED ROUTES===========================




app.get("/inventory", requireRole("manager", "employee"), (req, res) => {

    const items = db.prepare(`
        SELECT *
        FROM ITEM
        ORDER BY item_name
    `).all();

    res.render("inventory", {
        items
    });

});


app.post("/inventory/add", requireRole("manager", "employee"), (req, res) => {

    const {
        item_name,
        quantity,
        unit_price
    } = req.body;

    db.prepare(`
        INSERT INTO ITEM
        (item_name, quantity, unit_price)
        VALUES (?, ?, ?)
    `).run(item_name, quantity, unit_price);

    res.redirect("/inventory");

});


app.post("/inventory/delete", requireRole("manager", "employee"), (req, res) => {

    const { item_id } = req.body;

    db.prepare(`
        DELETE FROM ITEM
        WHERE item_id = ?
    `).run(item_id);

    res.redirect("/inventory");

});

app.post("/inventory/change", requireRole("manager", "employee"), (req, res) => {

    const {
        item_id,
        amount,
        change
    } = req.body;

    const quantityChange = Number(amount) * Number(change);

    db.prepare(`
        UPDATE ITEM
        SET quantity = quantity + ?
        WHERE item_id = ?
    `).run(quantityChange, item_id);

    res.redirect("/inventory");
});


const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});