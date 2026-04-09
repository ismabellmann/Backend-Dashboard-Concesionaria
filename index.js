const express = require("express");
const app = express();

//carga de archivo dotenv, y libreria os para obtener ip y puerto
require('dotenv').config();
const port = process.env.PORT || 3401;
var os = require('os');
const cors = require('cors') //cors


var bodyParser = require('body-parser');


const ip = os.networkInterfaces();
const localIp = ip.Ethernet.find((iface) => iface.family === "IPv4").address;


 app.use(
    cors({
      allowedHeaders: ["authorization", "Content-Type", "x-requested-with"], 
      exposedHeaders: ["authorization"], 
      origin: "*",
      methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
      preflightContinue: false
    }));
app.listen(port, () => {
 console.log(`Server is running on http://${localIp}:${port}`);
});

app.get("/", (req, res) =>{
  res.send("Hola mi server en Express");
});