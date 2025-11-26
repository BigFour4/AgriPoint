import mongoose from 'mongoose';


const userSchema = new mongoose.Schema({
    fName: { 
    type: String, 
    required: true, 
    trim: true,
     
},
    lName: { 
    type: String, 
    required: true, 
    trim: true,
     
},
    middlename: { 
    type: String, 
    required: false, 
    trim: true,
     
},


    email: { 
        type: String, 
        required: true, 
        unique: true, 
        lowercase: true,
        match: [/\S+@\S+\S.\S+/, "Invalid Email"] 
    },


    nin : {
        type: String,
        required: true,
        unique:true
    },

    phone: { 
        type: String, 
        required: true, 
        unique: true,
        match: [/^\+?[1-9]\d{1,14}$/, "Invalid Phonenumber"], 
    },
    
    password: { 
        type: String, 
        required: true 
    },
        
    role: {
        type: String,
        enum: 
        ['admin', 'farmer', 'buyer', 'logistics'],
        required: true,
    },

    avatar: {
        url: { type: String },
        
        public_id: { type: String },
    },
    is_active: { type: Boolean, default: true },
},
{ timestamps: true }
);


const User = mongoose.model('User', userSchema);
export default User;