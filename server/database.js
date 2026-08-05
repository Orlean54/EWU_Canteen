const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const dbFolder = path.join(__dirname, "database");

if (!fs.existsSync(dbFolder)) {
    fs.mkdirSync(dbFolder);
}

const db = new Database(path.join(dbFolder, "server.db"));

const schema = fs.readFileSync("schema.sql", "utf8");
db.exec(schema);

module.exports = db;