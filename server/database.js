const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const dbFolder = global.userDataPath ||
    path.join(__dirname, "database");

fs.mkdirSync(dbFolder, {
    recursive: true
});

const dbPath = path.join(dbFolder, "server.db");

const firstRun = !fs.existsSync(dbPath);

const db = new Database(dbPath);

// SQLite does not enforce foreign keys unless this is enabled for every
// connection.  Without it, deleting a user or food item can leave orphaned
// orders behind.
db.pragma("foreign_keys = ON");

if (firstRun) {

    const schemaPath = path.join(
        __dirname,
        "schema.sql"
    );

    const schema = fs.readFileSync(
        schemaPath,
        "utf8"
    );

    db.exec(schema);
}

module.exports = db;
