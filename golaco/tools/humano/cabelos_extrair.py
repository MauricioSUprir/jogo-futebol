# Cabelos (Etapa 5, a biblioteca de cabelos 3D): extrai de cada avatar Rocketbox (FBX, MIT) a cabeça (o material "head":
# o crânio pintado e, nos penteados volumosos, o casco inflado do cabelo) e os cards de cabelo (o material "opacity"), em
# numpy: posições no mundo do Blender (o repouso), normais, UV, triângulos e o peso do osso Head de cada vértice. Todos os
# avatares do pacote têm o MESMO esqueleto Bip01 (o osso Head no mesmo lugar) e o mesmo desenho de UV da cabeça.
# Uso (Blender como módulo, sempre com -I): python -I cabelos_extrair.py <pasta de saída> <avatar.fbx>...
#   → <pasta>/<avatar>.npz com cabeca_{pos,nor,uv,tri,wh} e cards_{pos,nor,uv,tri,wh} (os cards só quando o avatar tem)
import sys, os, bpy, numpy as np

saida = sys.argv[1]
os.makedirs(saida, exist_ok=True)
for arq in sys.argv[2:]:
    nome = os.path.basename(arq)[:-4]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=arq, automatic_bone_orientation=False)
    o = next(x for x in bpy.data.objects if x.type == 'MESH')
    me = o.data
    me.calc_loop_triangles()
    M = o.matrix_world
    P = np.array([(M @ v.co)[:] for v in me.vertices], np.float64)
    N3 = M.to_3x3().inverted().transposed()
    gi = {gr.name: gr.index for gr in o.vertex_groups}
    hidx = gi.get('Bip01 Head')
    wh = np.zeros(len(me.vertices))
    for v in me.vertices:
        for gr in v.groups:
            if gr.group == hidx: wh[v.index] = gr.weight
    uvl = me.uv_layers.active.data
    out = {}
    for parte, chave in (('cabeca', 'head'), ('cards', 'opacity')):
        tris = [t for t in me.loop_triangles if chave in me.materials[t.material_index].name]
        if not tris: continue
        # um vértice por (vértice, uv): a costura da UV duplica
        mapa, pos, uv, nor, wv, idx = {}, [], [], [], [], []
        for t in tris:
            tri = []
            for li, vi in zip(t.loops, t.vertices):
                u = tuple(round(x, 6) for x in uvl[li].uv)
                k = (vi, u)
                if k not in mapa:
                    mapa[k] = len(pos); pos.append(P[vi]); uv.append(u)
                    nor.append((N3 @ me.vertices[vi].normal)[:])
                    wv.append(wh[vi])
                tri.append(mapa[k])
            idx.append(tri)
        out[parte + '_pos'] = np.array(pos); out[parte + '_uv'] = np.array(uv); out[parte + '_nor'] = np.array(nor)
        out[parte + '_tri'] = np.array(idx, np.int32); out[parte + '_wh'] = np.array(wv)
    arm = next(x for x in bpy.data.objects if x.type == 'ARMATURE')
    out['osso_cabeca'] = np.array((arm.matrix_world @ arm.data.bones['Bip01 Head'].head_local)[:])
    np.savez(os.path.join(saida, nome + '.npz'), **out)
    print(nome, {k: v.shape for k, v in out.items() if k.endswith('_tri')})
