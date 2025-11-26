import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { DB } from './database/mongodb.js';
import { PORT } from './config/env.js';
import authRouter from "./routes/user.auth.route.js"
import farmerRouter from './routes/farmer.route.js';
import adminRouter from './routes/admin.route.js'
import buyerRouter from './routes/buyer.route.js';



const app = express();
app.use(cookieParser());
app.use(cors({
    origin: "http://localhost:4000",
    credentials: false, 
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["contenty-Type", "Authorization"]
    })),

app.use(express.urlencoded({extended:true}))
app.use(express.json())

//Router to signup and signin
app.use('/api/v1', authRouter)

//Farmers path
app.use('/api/v1', farmerRouter)

//admin path
app.use('/api/v1', adminRouter)

//Buyer path
app.use('/api/v1', buyerRouter)


app.listen(PORT, ()=> {
    DB()
    console.log("server is running")
})