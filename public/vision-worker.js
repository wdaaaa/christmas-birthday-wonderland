let landmarker;
self.onmessage=async ({data})=>{
  if(data.type==='init'){
    try{
      const {HandLandmarker}=await import(data.module);
      landmarker=await HandLandmarker.createFromOptions(data.wasm,data.options);
      self.postMessage({type:'ready'});
    }catch(error){
      self.postMessage({type:'error',message:String(error)});
    }
  }
  if(data.type==='frame'){
    try{
      const result=landmarker.detectForVideo(data.frame,data.time);
      self.postMessage({type:'result',result,time:data.time,aspect:data.aspect});
    }catch(error){
      self.postMessage({type:'error',message:String(error)});
    }finally{
      data.frame.close();
    }
  }
};