import sys,os,time;H=os.path.dirname(os.path.abspath(__file__));import bpy,math,json
import numpy as np
bpy.ops.wm.open_mainfile(filepath=H+'/out/counter.blend');exec(open(H+'/common.py').read())
from mathutils import Vector
J=bpy.data.objects['BAKE'];mode=sys.argv[sys.argv.index('--')+1]
if mode=='lm':
    N=2048;im=bpy.data.images.new('lm',N,N,float_buffer=True,alpha=False)
    for m in J.data.materials:
        n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;m.node_tree.nodes.active=n;n.select=True
    # 發光件自己不收光，用漫射色收
    S.cycles.samples=400;S.cycles.use_denoising=False;S.render.bake.use_pass_direct=True;S.render.bake.use_pass_indirect=True;S.render.bake.use_pass_color=False;S.render.bake.margin=6;S.render.bake.use_clear=True
    J.data.uv_layers.active=J.data.uv_layers['LM']
    bpy.ops.object.select_all(action='DESELECT');J.select_set(True);bpy.context.view_layer.objects.active=J
    t=time.time();bpy.ops.object.bake(type='DIFFUSE');print('bake',time.time()-t)
    a=np.empty(N*N*4,'f');im.pixels.foreach_get(a);np.save(H+'/out/lm.npy',a.reshape(N,N,4)[...,:3].astype('f2'))
else:
    for m in J.data.materials:
        if m.name=='menu':
            e=next(n for n in m.node_tree.nodes if n.type=='EMISSION');e.inputs['Color'].default_value=(.6,.6,.6,1);e.inputs['Strength'].default_value=1
    c=bpy.data.cameras.new('p');c.type='PANO'
    for ho in(c,getattr(c,'cycles',None)):
        try:ho.panorama_type='EQUIRECTANGULAR'
        except Exception as e:pass
    o=bpy.data.objects.new('p',c);S.collection.objects.link(o);o.location=(7.6,-7.25,1.55);o.rotation_euler=(math.pi/2,0,-math.pi/2);S.camera=o
    S.render.resolution_x=1024;S.render.resolution_y=512;S.cycles.samples=256;S.cycles.use_denoising=True
    S.render.image_settings.file_format='OPEN_EXR';S.render.filepath=H+'/out/env.exr';bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(H+'/out/env.exr');a=np.empty(1024*512*4,'f');im.pixels.foreach_get(a);np.save(H+'/out/env.npy',a.reshape(512,1024,4)[...,:3])
    # 模型輸出
    me=J.data;nl=len(me.loops);me.calc_loop_triangles();T=len(me.loop_triangles)
    tl=np.empty(T*3,'i');me.loop_triangles.foreach_get('loops',tl);tm=np.empty(T,'i');me.loop_triangles.foreach_get('material_index',tm);tp=np.empty(T,'i');me.loop_triangles.foreach_get('polygon_index',tp)
    v=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',v);v=v.reshape(-1,3);lv=np.empty(nl,'i');me.loops.foreach_get('vertex_index',lv)
    cn=np.empty(nl*3,'f');me.corner_normals.foreach_get('vector',cn);cn=cn.reshape(-1,3);uv=np.empty(nl*2,'f');me.uv_layers['LM'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
    pn=np.empty(len(me.polygons)*3,'f');me.polygons.foreach_get('normal',pn);pn=pn.reshape(-1,3);ck=np.zeros(len(me.polygons),'i');me.attributes['cake'].data.foreach_get('value',ck)
    P=v[lv[tl]];P=np.c_[P[:,0],P[:,2],-P[:,1]];Nn=cn[tl];Nn=np.c_[Nn[:,0],Nn[:,2],-Nn[:,1]];F=np.repeat(pn[tp],3,0);F=np.c_[F[:,0],F[:,2],-F[:,1]]
    np.savez(H+'/out/mesh.npz',P=P,N=Nn,F=F,U=uv[tl],m=np.repeat(tm,3),c=np.repeat(ck[tp],3),names=[m.name for m in me.materials])
    G=[]
    for ob in S.objects:
        if ob.get('m')=='glass':
            e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
            for t in e.loop_triangles:
                for k in range(3):
                    q=ob.matrix_world@e.vertices[t.vertices[k]].co;n=e.corner_normals[t.loops[k]].vector;G.append([q.x,q.z,-q.y,n.x,n.z,-n.y])
    np.save(H+'/out/glass.npy',np.array(G,'f'));print('tris',T,'glass',len(G)//3)
