"""Observe actual Web Audio playback of game sound effects."""
SAMPLE_PROBE = """
window.sampleStarts=[];
const samples=new WeakMap(), files=new WeakMap();
const read=Response.prototype.arrayBuffer;
Response.prototype.arrayBuffer=async function(){
  const data=await read.call(this);
  if(this.url.includes('/sfx/'))files.set(data,this.url.split('/').pop());
  return data;
};
const decode=BaseAudioContext.prototype.decodeAudioData;
BaseAudioContext.prototype.decodeAudioData=async function(data,...args){
  const buffer=await decode.call(this,data,...args);
  if(files.has(data))samples.set(buffer,files.get(data));
  return buffer;
};
const start=AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start=function(...args){
  if(samples.has(this.buffer))sampleStarts.push({name:samples.get(this.buffer),loop:this.loop});
  return start.apply(this,args);
};
"""
