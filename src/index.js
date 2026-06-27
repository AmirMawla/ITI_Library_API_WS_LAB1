const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const path = require('path');
const cors = require('cors');
const swaggerDocument = YAML.load(path.join(__dirname, '../swagger.yaml'));


const authorsRouter = require('./routes/authors');
const booksRouter   = require('./routes/books');
const loansRouter   = require('./routes/loans');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors())


app.use('/authors', authorsRouter);
app.use('/books',   booksRouter);
app.use('/loans',   loansRouter);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));


app.listen(PORT, () => {
  console.log(`Library API running on http://localhost:${PORT}`);
});
