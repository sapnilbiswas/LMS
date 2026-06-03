import express from 'express';
const app = express();
const router = express.Router();
router.post('/:id/register', (req, res) => {
  res.json({ id: req.params.id, type: typeof req.params.id });
});
app.use('/contests', router);
import request from 'supertest';
async function test() {
  const r1 = await request(app).post('/contests/undefined/register');
  console.log('undefined string:', r1.body);
  const r2 = await request(app).post('/contests//register');
  console.log('empty string status:', r2.status);
  const r3 = await request(app).post('/contests/123/register');
  console.log('123 string:', r3.body);
}
test();
