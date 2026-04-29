const mongoose = require("mongoose");

const Schema= mongoose.Schema;
const CampSchema = new Schema({
    title: String,
    image: [
        {
            url:String,
            filename:String
        }
    ],
    geometry:{
        type:{
            type: String,
            enum:["Point"],
            required:true
        },
        coordinates:{
            type:[Number],
            required:true
        }
    },
    price: Number,
    description: String,
    location: String,
    author : {
        type: Schema.Types.ObjectId,
        ref:"User"
    },
    reviews :[{
        type: Schema.Types.ObjectId,ref:"Review"
    }]
});

const reviewSchema=new Schema({
    body : String,
    rating: Number,
    author :{
        type : Schema.Types.ObjectId,
        ref :"User"
    }
})
const Review=mongoose.model("Review",reviewSchema)


const Campground = mongoose.model("Campground", CampSchema);

module.exports = { Campground, Review }