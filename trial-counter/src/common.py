import bpy
S=bpy.context.scene;S.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences
for t in('OPTIX','CUDA'):
    try:p.compute_device_type=t;p.get_devices();break
    except TypeError:pass
for d in p.devices:d.use=d.type!='CPU'
S.cycles.device='GPU';S.cycles.max_bounces=8;S.cycles.diffuse_bounces=6
S.view_settings.view_transform='Standard'
