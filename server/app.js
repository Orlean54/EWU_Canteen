const express = require('express');
const path = require('path');
const { engine } = require('express-handlebars');
const db = require('./database');
const session = require('express-session')
const app = express();

const USER_ROLES = new Set(["manager", "employee", "student"]);



app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.engine('handlebars', engine({
    helpers: {
        eq: (a, b) => a === b //needed for authorizing top bar 
    }
}));

app.set("views", path.join(__dirname, "views"));
app.set('view engine', 'handlebars');


app.use(session({
    secret: "ahsofw73fhawo3h7afowhf9oa8wf9aw8hf",
    resave: false,
    saveUninitialized: false
}));

app.use((req, res, next) => {
    res.locals.user = req.session.user; //makes logged in user available to handlebars template 
    next();
});





app.use((req, res, next) => {

    if (!checkAdmin() &&               //for showing the admin setup portal
        req.path !== "/setup" &&            
        req.path !== "/setup/create") {     //prevents infinite return loops
        return res.redirect("/setup");
    }

    next();
});


app.get("/setup", (req, res) => {
    res.render("setup");
});


//CREATION OF ADMIN USER ONLY 
app.post("/setup/create", (req, res) => {

    const { name, email, password } = req.body;
    if (checkAdmin()) {         //if admin user already exist, redirect to login 
        return res.redirect("/");
    }

    if (!name?.trim() || !email?.trim() || !password) {
        return badRequest(res, "Name, email, and password are required.");
    }
 
    db.prepare(`
        INSERT INTO USER_TABLE                  
        (name, email, password, role)
        VALUES (?, ?, ?, ?)
    `).run(name, email, password, "admin");

    res.redirect("/");
});



app.get("/", (req, res) => {

    if (!req.session.user) {
        return res.redirect("/login");
    }
    const user = req.session.user;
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



app.get("/login", (req, res) => {

    if (req.session.user) {
        return res.redirect("/");
    }
    else {
        res.render("login");
    }
});


app.post("/login", (req, res) => {

    const { email, password } = req.body;
    const user = db.prepare(`
        SELECT *
        FROM USER_TABLE
        WHERE email = ?
    `).get(email);

    req.session.user = user;
    if (!user || user.password !== password) {
        return res.redirect("/invalid-login");
    }
    
    return res.redirect("/");
});

app.get("/invalid-login", (req, res) => {
    res.render("error", {
        message: "Wrong Username or Password. Please Try Again.",
        backUrl: "/login"
    });
});

app.get("/logout", (req, res) => {

    req.session.destroy(() => { //desroys the sesion token 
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
    if (!name?.trim() || !email?.trim() || !password || !USER_ROLES.has(role)) {
        return badRequest(res, "Provide a name, email, password, and valid role.");
    }

    db.prepare(`
        INSERT INTO USER_TABLE
        (name, email, password, role)
        VALUES (?, ?, ?, ?)
    `).run(name, email, password, role);

    res.redirect("/admin/users");

});

app.post("/admin/users/delete", requireRole("admin"), (req, res) => {

    const { user_id } = req.body;
    if (!isPositiveInteger(user_id)) {
        return badRequest(res, "Invalid user ID.");
    }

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
    if (!name?.trim() || !category?.trim() || !isNonNegativeNumber(price)) {
        return badRequest(res, "Provide a food name, category, and valid price.");
    }

    db.prepare(`
        INSERT INTO FOOD_ITEM
        (name, category, price, is_available)
        VALUES (?, ?, ?, 1)
    `).run(name, category, price);

    res.redirect("/manager/food");

});


app.post("/manager/food/delete", requireRole("manager"), (req, res) => {

    const { food_id } = req.body;
    if (!isPositiveInteger(food_id)) {
        return badRequest(res, "Invalid food ID.");
    }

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
    if (!name?.trim() || !email?.trim() || !password) {
        return badRequest(res, "Name, email, and password are required.");
    }

    db.prepare(`
        INSERT INTO USER_TABLE
        (name, email, password, role)
        VALUES (?, ?, ?, 'employee')
    `).run(name, email, password);

    res.redirect("/manager/employees");

});

app.post("/manager/employees/delete", requireRole("manager"), (req, res) => {

    const { user_id } = req.body;
    if (!isPositiveInteger(user_id)) {
        return badRequest(res, "Invalid user ID.");
    }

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
    if (!isPositiveInteger(order_id)) {
        return badRequest(res, "Invalid order ID.");
    }

    db.prepare(`
        UPDATE CUSTOMER_ORDER
        SET status = 'done'
        WHERE order_id = ? AND status = 'cooking'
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
    if (!isPositiveInteger(food_id) || !isPositiveInteger(quantity)) {
        return badRequest(res, "Select a food item and a positive quantity.");
    }

    // Get the food
    const food = db.prepare(`
        SELECT *
        FROM FOOD_ITEM
        WHERE food_id = ? AND is_available = 1
    `).get(food_id);

    if (!food) {
        return badRequest(res, "That food item is not available.");
    }

    const total = food.price * quantity;

    const createOrder = db.transaction(() => {
        const result = db.prepare(`
        INSERT INTO CUSTOMER_ORDER
        (user_id, order_time, status, total_amount)
        VALUES (?, datetime('now'), 'cooking', ?)
        `).run(req.session.user.user_id, total);

        const order_id = result.lastInsertRowid;

        db.prepare(`
        INSERT INTO ORDER_ITEM
        (order_id, food_id, quantity, subtotal)
        VALUES (?, ?, ?, ?)
        `).run(order_id, food_id, quantity, total);
    });

    createOrder();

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
    if (!item_name?.trim() || !isNonNegativeNumber(quantity) || !isNonNegativeNumber(unit_price)) {
        return badRequest(res, "Provide an item name, quantity, and unit price.");
    }

    db.prepare(`
        INSERT INTO ITEM
        (item_name, quantity, unit_price)
        VALUES (?, ?, ?)
    `).run(item_name, quantity, unit_price);

    res.redirect("/inventory");

});


app.post("/inventory/delete", requireRole("manager", "employee"), (req, res) => {

    const { item_id } = req.body;
    if (!isPositiveInteger(item_id)) {
        return badRequest(res, "Invalid item ID.");
    }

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
    if (!isPositiveInteger(item_id) || !isPositiveInteger(amount) || ![-1, 1].includes(Number(change))) {
        return badRequest(res, "Invalid inventory update.");
    }

    const quantityChange = Number(amount) * Number(change);

    db.prepare(`
        UPDATE ITEM
        SET quantity = quantity + ?
        WHERE item_id = ? AND quantity + ? >= 0
    `).run(quantityChange, item_id, quantityChange);

    res.redirect("/inventory");
});


// Keep database errors (such as duplicate emails or deleting a referenced
// record) from becoming an unhelpful stack trace in the browser.
app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).send(error.message);
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});


//==============================HELPER FUNCTIONS===========================


function isPositiveInteger(value) {
    return Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function isNonNegativeNumber(value) {
    return typeof value === "string" && value.trim() !== "" &&
        Number.isFinite(Number(value)) && Number(value) >= 0;
}

function badRequest(res, message) {
    return res.status(400).render("error", {
        message,
        backUrl: "/login"
    });
}

function checkAdmin() {
    return !!db.prepare(
        "SELECT user_id FROM USER_TABLE WHERE role = 'admin' LIMIT 1"
    ).get();
}



function requireLogin(req, res, next) {

    if (!req.session.user) {
        return res.redirect("/");
    }

    next();
}


function requireRole(...roles) {
    return (req, res, next) => {

        if (!req.session.user) {
            return res.redirect("/"); //if wrong user, redirect to login 
        }

        if (!roles.includes(req.session.user.role)) { //if wrong role, deny 
            return res.send("Access denied.");
        }

        next();
    };
}
