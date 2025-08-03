// functions/app.js
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const spotifyRoutes = require('./routes/spotifyRoutes');
const recommendRoutes = require('./routes/recommendRoutes');
const testRoutes = require('./routes/testRoutes')

const app = express();

app.use(cors({ origin: true }));
// app.use(express.json());

app.use('/auth', express.json(), authRoutes); // /auth/*
app.use('/spotify', express.json(), spotifyRoutes);
app.use('/test', express.json(), testRoutes);
app.use('/recommend', recommendRoutes);

// const PORT = process.env.PORT || 3000;
// app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
// });

module.exports = app;
