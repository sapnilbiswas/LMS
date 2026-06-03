import express from 'express';
const app = express();
app.post('/contests/:id/register', (req, res) => {
  res.json({ id: req.params.id, type: typeof req.params.id });
});
import request from 'supertest';
request(app).post('/contests/undefined/register').then(res => {
  console.log("Response for /contests/undefined/register:", res.body);
});
request(app).post('/contests//register').then(res => {
  console.log("Response for /contests//register:", res.body, res.status);
});
