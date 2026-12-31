"""OpenCL GPU baker. Median-split triangle hierarchy, eight triangles per leaf."""
import ctypes as c, numpy as np, sys
from pathlib import Path
root=Path(__file__).resolve().parent
cache=root/'cache'
P=c.c_void_p
ref=c.byref
cl=c.WinDLL('OpenCL')
def check(e):
    if e: raise RuntimeError(e)
def make(fn,*args):
    fn.restype=P
    e=c.c_int()
    result=fn(*args,ref(e))
    check(e.value)
    return P(result)
platform=P();dev=P()
check(cl.clGetPlatformIDs(1,ref(platform),None))
check(cl.clGetDeviceIDs(platform,4,1,ref(dev),None))
s=c.create_string_buffer(8192)
check(cl.clGetDeviceInfo(dev,0x102b,len(s),s,None))
print(s.value,flush=True)
ctx=make(cl.clCreateContext,None,1,ref(dev),None,None)
queue=make(cl.clCreateCommandQueue,ctx,dev,0)
def bake(i):
    a=np.load(cache/f'tri{i}.npy')
    L=1<<((len(a)-1)//8).bit_length()
    ids=np.arange(8*L,dtype='i')%len(a)
    centers=a.mean(1)
    width=len(ids)
    while width>8:
        ids=ids.reshape(-1,width)
        xyz=centers[ids]
        axis=np.ptp(xyz,axis=1).argmax(1)
        keys=xyz[np.arange(len(ids))[:,None],np.arange(width),axis[:,None]]
        ids=np.take_along_axis(ids,keys.argpartition(width//2),1)
        width//=2
    tri=np.zeros((8*L,3,4),'f')
    tri[:,:,:3]=a[ids.ravel()]
    box=np.zeros((2*L,2,4),'f')
    v=tri.reshape(L,24,4)
    box[L:,0]=v.min(1)-.00001
    box[L:,1]=v.max(1)+.00001
    k=L
    while k>1:
        b=box[k:2*k].reshape(-1,2,2,4)
        box[k//2:k,0]=b[:,:,0].min(1)
        box[k//2:k,1]=b[:,:,1].max(1)
        k//=2
    tri[:,1:]-=tri[:,:1]
    lights=np.load(cache/f'lights{i}.npy')
    h=(np.arange(40)+.5)/20-1
    r=np.sqrt(1-h*h);ang=np.arange(40)*2.39996323
    dirs=np.stack([r*np.cos(ang),r*np.sin(ang),h,h*0],1).astype('f')
    weights=np.stack([h.clip(0),np.abs(dirs[:,:2]).sum(1)/4],1).astype('f')
    weights/=weights.sum(0)
    src=c.c_char_p((root/'bake.cl').read_bytes())
    prog=make(cl.clCreateProgramWithSource,ctx,1,ref(src),None)
    flags=f'-DLEAVES={L} -DNL={len(lights)} -DHEIGHT={3.45 if not i else 4.6 if i==1 else 4.35}f'
    if not i:flags+=" -DGARAGE"
    if cl.clBuildProgram(prog,1,ref(dev),flags.encode(),None,None):
        cl.clGetProgramBuildInfo(prog,dev,0x1183,len(s),s,None)
        raise RuntimeError(s.value)
    kernel=make(cl.clCreateKernel,prog,b'bake')
    N=27*16384
    direct=np.empty((N,4),'f');hits=np.empty((N,40),'i');solid=np.empty(N,'i')
    buffers=[]
    outputs=[direct,hits,solid]
    for j,a in enumerate([box,tri,lights,dirs]+outputs):
        buf=make(cl.clCreateBuffer,ctx,33,c.c_size_t(a.nbytes),P(a.ctypes.data))
        buffers.append(buf)
        check(cl.clSetKernelArg(kernel,j,c.sizeof(P),ref(buf)))
    for start in range(0,N,8192):
        check(cl.clEnqueueNDRangeKernel(queue,kernel,1,ref(c.c_size_t(start)),ref(c.c_size_t(8192)),None,0,None,None))
        check(cl.clFinish(queue))
    for a,b in zip(outputs,buffers[4:]):
        check(cl.clEnqueueReadBuffer(queue,b,1,0,c.c_size_t(a.nbytes),P(a.ctypes.data),0,None,None))
    for b in buffers:cl.clReleaseMemObject(b)
    print(i,direct.mean(0),solid.mean(),flush=True)
    np.savez(cache/f'full{i}.npz',direct=direct,hits=hits,weights=weights,solid=solid.astype(bool),contact=np.load(cache/f'contact{i}.npy'))
for arg in sys.argv[1:] or '123':bake(int(arg))
