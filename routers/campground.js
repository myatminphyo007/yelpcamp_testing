const mongoose=require("mongoose");
const path=require("path")
const express=require("express");
const methodOverride = require('method-override')
const ejsMate=require("ejs-mate")
const app=express();
const AppError=require("../error")
const router=express.Router()
const session=require("express-session")
const flash=require("connect-flash")

const {storage}=require("../cloudinary/index")
const multer=require("multer")
const upload=multer({storage})

const mbxGeocoding= require('@mapbox/mapbox-sdk/services/geocoding');


const {isLoggedIn,isReviewAuthor}=require("../middleware")


const mapBoxToken=process.env.MAPBOX_TOKEN
const geoCoder=mbxGeocoding({accessToken: mapBoxToken})

const catchAsync = (fn) => {
    return function(req,res,next){
        fn(req,res,next).catch(next);
    }
}
const {Campground,Review}=require("../models/camp");

router.get("/campgrounds",async(req,res)=>{
    const campgrounds=await Campground.find({})
    
    res.render("campgrounds/index",{campgrounds})
})


//create
router.get("/campgrounds/create",isLoggedIn,(req,res)=>{
    res.render("campgrounds/create")
})

//edit
router.get("/campgrounds/show/:id", async (req, res) => {
    const { id } = req.params;

    const campground = await Campground.findById(id)
        .populate({ path: "reviews", populate: { path: "author" } })
        .populate("author");

    

    res.render("campgrounds/show", { campground });
});

//create post
router.post("/campgrounds",upload.array("image"),isLoggedIn,catchAsync(async(req,res,next)=>{

        const geoData=await geoCoder.forwardGeocode({
            query : req.body.campground.location,
            limit:1
        }).send()
        

        if(!req.body.campground.title){
            throw new AppError("No Title",404)
        }
        const campground= new Campground(req.body.campground);
        campground.geometry=geoData.body.features[0].geometry;
        campground.image=req.files.map(f=>({url:f.path,filename:f.filename}))
        campground.author=req.user._id
        await campground.save()
        console.log(campground)
        req.flash("success","Successfully made new Campground")
        res.redirect("/campgrounds")
    
}))

//reviews
router.post("/campgrounds/:id/reviews", async (req, res) => {

    const { id } = req.params;

    const review = new Review(req.body.review);

    const campground = await Campground.findById(id);
    review.author = req.user._id;
    campground.reviews.push(review);
    
    await review.save();
    await campground.save();

    res.redirect(`/campgrounds/show/${id}`);
});

//review delete
router.delete("/campgrounds/:campId/reviews/:reviewId",isReviewAuthor,async(req,res)=>{
    const {campId,reviewId}=req.params
    const campground=await Campground.findById(campId)
    
    campground.reviews.pull(reviewId)
    await campground.save()
    await Review.findByIdAndDelete(reviewId)
    req.flash("Success","Successfully Deleted")
    res.redirect(`/campgrounds/show/${campId}`);
})
module.exports=router