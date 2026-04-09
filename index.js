const express = require("express");
const app = express();
const port = process.env.PORT || 3400;
var os = require('os');

app.get("/", (req, res) => {
  res.send("Hello World!");
});


const ip = os.networkInterfaces();
const localIp = ip.Ethernet.find((iface) => iface.family === "IPv4").address;



app.listen(port, () => {
 console.log(`Server is running on http://${localIp}:${port}`);
});

