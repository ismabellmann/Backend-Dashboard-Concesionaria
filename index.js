const express = require("express");
const app = express();
const path = require("path");

//carga de archivo dotenv, y libreria os para obtener ip y puerto
require("dotenv").config();
const port = process.env.PORT || 3401;
var os = require("os");
const cors = require("cors"); //cors
const cookieParser = require("cookie-parser");

const bodyParser = require("body-parser");

// Serve static files from uploads directory
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const networkInterfaces = os.networkInterfaces();

let localIp = "127.0.0.1";
const platform = os.platform();

for (const [interfaceName, addresses] of Object.entries(networkInterfaces)) {
  const isLinux = platform === "linux";
  const isWindows = platform === "win32";

  if (
    (isLinux && interfaceName.startsWith("en")) ||
    (isWindows && interfaceName.includes("Ethernet")) ||
    (isWindows && interfaceName.includes("Wi-Fi"))
  ) {
    const ipv4 = addresses.find(
      (addr) => addr.family === "IPv4" && !addr.internal,
    );
    if (ipv4) {
      localIp = ipv4.address;
      break;
    }
  }
}

console.log(`Local IP: ${localIp}`);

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
const notas_routes = require("./routes/notas.route");
const consignaciones = require("./routes/consignaciones.route");

app.use("/api/auth", login_routes);
app.use("/api/inv", autos_routes);
app.use("/api/ct", contactos_routes);
app.use("/api/notes", notas_routes);
