float trace(global float4 *box,global float4 *tri,float3 p,float3 d,float limit,int *back){
 int stack[32],n=0,node=1;
 float3 inv=1.f/select(d,(float3)(1e-12f),fabs(d)<1e-12f);
 do{
  float3 a=(box[node*2].xyz-p)*inv,b=(box[node*2+1].xyz-p)*inv;
  float3 l=fmin(a,b),h=fmax(a,b);
  if(max(0.f,max(l.x,max(l.y,l.z)))<=min(limit,min(h.x,min(h.y,h.z)))){
   if(node<LEAVES){stack[n++]=node*2+1;node*=2;continue;}
   for(int j=(node-LEAVES)*24,k=j+24;j<k;j+=3){
    float3 e=tri[j+1].xyz,f=tri[j+2].xyz,s=p-tri[j].xyz,t=cross(d,f);
    float det=dot(e,t);
    if(fabs(det)<1e-10f)continue;
    float u=dot(s,t)/det;
    if(u<0||u>1)continue;
    float3 r=cross(s,e);
    float v=dot(d,r)/det,dist=dot(f,r)/det;
    if(v>=0&&u+v<=1&&dist>.0001f&&dist<limit){limit=dist;*back=det<0;}
   }
  }
  if(!n)break;
  node=stack[--n];
 }while(1);
 return limit;
}
kernel void bake(global float4 *box,global float4 *tri,global float4 *lights,global float4 *dirs,global float4 *out,global int *hits,global int *solid){
 int id=get_global_id(0),layer=id/16384;
 float3 p=(float3)(((id%128)+.5f)/8,-((id/128%128)+.5f)/8,layer==26?.005f:(layer+.5f)*HEIGHT/26);
 #ifdef GARAGE
 p.x=p.x*1.5f-4.f;p.y*=1.325f;
 #endif
 int back=0,count=0;
 float4 field=0;
 uint seed=(id+1u)*2654435769u;
 for(int j=0;j<256;j++){
  seed=1664525u*seed+1013904223u;
  float h=sqrt(((j/16)+(seed>>8)*0x1p-24f)/16);
  seed=1664525u*seed+1013904223u;
  float a=((j%16)+(seed>>8)*0x1p-24f)*.3926990817f;
  float3 d=(float3)(cos(a)*sqrt(1-h*h),sin(a)*sqrt(1-h*h),h);
  #ifdef GARAGE
  float t=-p.y/d.y, x=p.x+t*d.x;
  if(t<=0||x<7.05f||x>11.2f||p.z+t*d.z>HEIGHT)continue;
  #endif
  if(trace(box,tri,p,d,100.f,&back)==100.f){
   field.x+=1.f/256;field.y+=(fabs(d.x)+fabs(d.y))/(1024*max(h,.015625f));
  }
 }
 for(int j=0;j<NL;j++){
  float3 v=lights[j].xyz-p;float r=length(v);
  if(v.z<=0||r>10)continue;
  v/=r;
  if(trace(box,tri,p,v,r-.025f,&back)>=r-.025f){
   float w=lights[j].w*v.z*v.z*v.z/(.42f+r*r);
   field.z+=w*v.z;field.w+=w*(fabs(v.x)+fabs(v.y))*.25f;
  }
 }
 for(int j=0;j<40;j++){
  float3 d=dirs[j].xyz;
  float r=trace(box,tri,p,d,100.f,&back);
  float3 q=p+d*(r-.13f);
  #ifdef GARAGE
  q.x=(q.x+4.f)/1.5f;q.y/=1.325f;
  #endif
  hits[id*40+j]=r==100.f?-1:clamp((int)(q.z*26/HEIGHT),0,25)*16384+clamp((int)(-q.y*8),0,127)*128+clamp((int)(q.x*8),0,127);
  if(r<100)count+=back;
 }
 solid[id]=count>24;out[id]=field;
}
