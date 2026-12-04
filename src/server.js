const app = require('./app');
const config = require('./config');

app.listen(config.port, '0.0.0.0', () => {
  console.log(`SportPit & Gear API is running at http://localhost:${config.port}`);
  console.log(`Swagger UI: http://localhost:${config.port}/api/docs`);
});
