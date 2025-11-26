export class CustomResponse {

    constructor(res){this.res=res}
  
   success (code, message, data=null){
    
        return this.res.status(code).json({
        success: true,
        code,
        message,
        data
    })
}
   
   error (code, message, data=null){    
        return this.res.status(code).json({
        success: false,
        code,
        message,
        data
    })

}
}