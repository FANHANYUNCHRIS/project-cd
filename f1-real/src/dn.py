import sys,os;H=os.path.dirname(os.path.abspath(__file__));import bpy,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
a=np.load(H+'/out/lm.npy').astype('f');N=a.shape[0]
im=bpy.data.images.new('i',N,N,float_buffer=True,alpha=False);b=np.ones((N,N,4),'f');b[...,:3]=np.minimum(a,6);im.pixels.foreach_set(b.ravel());im.filepath_raw=H+'/out/lm.exr';im.file_format='OPEN_EXR';im.save()
im=bpy.data.images.load(H+'/out/lm.exr')
t=bpy.data.node_groups.new('c','CompositorNodeTree');S.compositing_node_group=t
t.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor')
i=t.nodes.new('CompositorNodeImage');i.image=im;d=t.nodes.new('CompositorNodeDenoise');o=t.nodes.new('NodeGroupOutput')
t.links.new(i.outputs[0],d.inputs['Image']);t.links.new(d.outputs[0],o.inputs[0])
c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));S.collection.objects.link(c);S.camera=c
S.render.resolution_x=S.render.resolution_y=N;S.render.image_settings.file_format='OPEN_EXR';S.render.filepath=H+'/out/lmd.exr';S.render.use_compositing=True
bpy.ops.render.render(write_still=True)
r=bpy.data.images.load(H+'/out/lmd.exr');q=np.empty(N*N*4,'f');r.pixels.foreach_get(q);q=q.reshape(N,N,4)[...,:3];np.save(H+'/out/lmd.npy',q.astype('f2'));print('差',np.abs(q-np.minimum(a,6)).mean(),q.mean())
