const express = require("express");
const app = express();

//carga de archivo dotenv, y libreria os para obtener ip y puerto
require("dotenv").config();
const port = process.env.PORT || 3401;
var os = require("os");
const cors = require("cors"); //cors
const cookieParser = require("cookie-parser");

const bodyParser = require("body-parser");

const ip = os.networkInterfaces();
const localIp = ip.Ethernet.find((iface) => iface.family === "IPv4").address;

// parse application/x-www-form-urlencoded
app.use(bodyParser.urlencoded());

// parse application/json
app.use(bodyParser.json());

app.use(
  cookieParser(),
  cors({
    allowedHeaders: ["authorization", "Content-Type", "x-requested-with"],
    exposedHeaders: ["authorization"],
    origin: "*",
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
    preflightContinue: false,
  }),
);
app.listen(port, () => {
  console.log(`Server is running on http://${localIp}:${port}`);
});

app.get("/", (req, res) => {
  res.send("Hola mi server en Express");
});

const login_routes = require("./routes/login.route");
const autos_routes = require("./routes/vehiculos.route");
const contactos_routes = require("./routes/contactos.route");

app.use("/api/auth", login_routes);
app.use("/api/inv", autos_routes);
app.use("/api/ct", contactos_routes);
