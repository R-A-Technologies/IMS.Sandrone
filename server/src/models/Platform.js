import mongoose from 'mongoose';
const { Schema } = mongoose;
export const Company = mongoose.model('Company', new Schema({
  user:{type:Schema.Types.ObjectId,ref:'User',required:true,unique:true}, name:{type:String,required:true,trim:true}, industry:{type:String,required:true}, website:String, description:String, location:String, approval:{type:String,enum:['pending','approved','rejected'],default:'pending',index:true}, approvedAt:Date
},{timestamps:true}));
export const InternshipRequirement = mongoose.model('InternshipRequirement', new Schema({
  company:{type:Schema.Types.ObjectId,ref:'Company',required:true,index:true}, title:{type:String,required:true}, role:{type:String,required:true}, responsibilities:{type:String,required:true}, stipend:{type:Number,min:0,required:true}, duration:{type:String,required:true}, industry:{type:String,required:true,index:true}, skills:[String], openings:{type:Number,min:1,default:1}, status:{type:String,enum:['pending','published','closed','rejected'],default:'pending',index:true}
},{timestamps:true}));
export const InternAssignment = mongoose.model('InternAssignment', new Schema({
  intern:{type:Schema.Types.ObjectId,ref:'Intern',required:true,index:true}, company:{type:Schema.Types.ObjectId,ref:'Company',required:true,index:true}, requirement:{type:Schema.Types.ObjectId,ref:'InternshipRequirement',required:true}, stipend:{type:Number,min:0,default:0}, assignedBy:{type:Schema.Types.ObjectId,ref:'User',required:true}, status:{type:String,enum:['assigned','active','completed','withdrawn'],default:'assigned'}
},{timestamps:true}));
InternAssignment.schema.index({intern:1,company:1,requirement:1},{unique:true});
export const ProgressUpdate = mongoose.model('ProgressUpdate', new Schema({
  intern:{type:Schema.Types.ObjectId,ref:'Intern',required:true,index:true}, period:{type:String,enum:['daily','weekly','monthly'],required:true}, summary:{type:String,required:true,maxlength:3000}, tasks:[String], hours:{type:Number,min:0,max:24}, blockers:String, mood:{type:String,enum:['great','good','okay','difficult'],default:'good'}, submittedAt:{type:Date,default:Date.now,index:true}, reviewedBy:{type:Schema.Types.ObjectId,ref:'User'}, mentorFeedback:String
},{timestamps:true}));
export const Notification = mongoose.model('Notification', new Schema({
  recipient:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true}, sender:{type:Schema.Types.ObjectId,ref:'User'}, type:{type:String,enum:['system','mentor','progress','review','company','assignment','chat'],default:'system'}, title:{type:String,required:true,maxlength:120}, message:{type:String,required:true,maxlength:1000}, readAt:Date, createdAt:{type:Date,default:Date.now}, expiresAt:{type:Date,required:true,index:{expireAfterSeconds:0}}
},{timestamps:false}));
export const MentorMessage = mongoose.model('MentorMessage', new Schema({
  intern:{type:Schema.Types.ObjectId,ref:'Intern',required:true,index:true}, mentor:{type:Schema.Types.ObjectId,ref:'User',required:true}, sender:{type:Schema.Types.ObjectId,ref:'User',required:true}, body:{type:String,required:true,maxlength:2000}, createdAt:{type:Date,default:Date.now,index:true}, expiresAt:{type:Date,required:true,index:{expireAfterSeconds:0}}
},{timestamps:false}));

export const ActivityLog = mongoose.model('ActivityLog', new Schema({actor:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},intern:{type:Schema.Types.ObjectId,ref:'Intern',index:true},action:{type:String,required:true},detail:{type:String,maxlength:1000},createdAt:{type:Date,default:Date.now,index:true}},{timestamps:false}));
