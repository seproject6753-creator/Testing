import 'dotenv/config';
import e from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import mongoose from 'mongoose';
import router from './Authentication/authRoutes.js';  

const app = e();
const PORT = process.env.PORT || 5000;
const MONGO_URL = process.env.MONGO_URI;

app.use(cors());
app.use(bodyParser.json()); 
app.use('/auth', router);
app.get('/', (req, res) => {
    res.status(200).send('OK');
});
await mongoose.connect(MONGO_URL).then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}   ).catch((err) => {

    console.error('Error connecting to MongoDB:', err);
}   );

