const express=require("express")
const mongoose = require('mongoose');

const passportLocalMongoose = require('passport-local-mongoose').default;

const userSchema=new mongoose.Schema({
    email : {
        type :String,
        required : true,
        unique : true
    }
})

userSchema.plugin(passportLocalMongoose);

User=mongoose.model("User",userSchema)

module.exports=User