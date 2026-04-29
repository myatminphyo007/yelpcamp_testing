const {Campground,Review}=require("./models/camp")


module.exports.isLoggedIn=(req,res,next)=>{
     if(!req.isAuthenticated()){
        req.session.ReturnTo=req.originalUrl
        req.flash("success","Fuck You Go make acoount yourself bicth")
        return res.redirect("/login")
        }
        next()
}

module.exports.storeReturn=(req,res,next)=>{
    if(req.session.ReturnTo){
        res.locals.ReturnTo=req.session.ReturnTo
    }
    next()
}

module.exports.isAuthor=async(req,res,next)=>{
    const {id}=req.params;
    const campground=await Campground.findById(id);
    if(!campground.author.equals(req.user._id)){
        req.flash("success","You ar not the owner of post")
        return res.redirect(`/campgrounds/show/${id}`)
    }
    next()
}

module.exports.isReviewAuthor = async (req, res, next) => {
    const { campId, reviewId } = req.params;
    const campground = await Campground.findById(campId);
    const review = await Review.findById(reviewId);

    const isReviewAuthor = review.author.equals(req.user._id);
    const isCampgroundAuthor = campground.author.equals(req.user._id);

    if (isReviewAuthor || isCampgroundAuthor) {
        return next(); // ✅ allowed — exit early
    }

    req.flash("error", "You do not have permission to delete this review");
    return res.redirect(`/campgrounds/show/${campId}`);
};