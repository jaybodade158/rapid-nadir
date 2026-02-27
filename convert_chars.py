"""
Blender batch conversion — combines Kenney's characterMedium.fbx base mesh
with separate idle.fbx, run.fbx, jump.fbx animation files into a single GLB.
Each GLB gets a different skin texture applied.

Run with:
  blender --background --python convert_chars.py
"""

import bpy
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
KENNEY_DIR = os.path.join(BASE_DIR, 'assets', 'models', 'kenney')
OUT_DIR = os.path.join(BASE_DIR, 'assets', 'models', 'characters')
os.makedirs(OUT_DIR, exist_ok=True)

# Characters: (pack_folder, skin_filename, output_name, display_name)
CHARACTERS = [
    ('pack1', 'survivorFemaleA.png', 'survivorFemaleA', 'Survivor F'),
    ('pack1', 'survivorMaleB.png',   'survivorMaleB',   'Survivor M'),
    ('pack1', 'zombieA.png',          'zombieA',          'Zombie A'),
    ('pack1', 'zombieC.png',          'zombieC',          'Zombie C'),
    ('pack3', 'humanFemaleA.png',     'humanFemaleA',     'Human F'),
    ('pack3', 'humanMaleA.png',       'humanMaleA',       'Human M'),
    ('pack3', 'zombieFemaleA.png',    'zombieFemaleA',    'Zombie FemA'),
    ('pack3', 'zombieMaleA.png',      'zombieMaleA',      'Zombie MaleA'),
]

ANIM_NAMES = ['idle', 'run', 'jump']


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_fbx(fbx_path, use_anim=True):
    """Import FBX with all options. Returns True on success."""
    if not os.path.exists(fbx_path):
        return False
    try:
        bpy.ops.import_scene.fbx(
            filepath=fbx_path,
            use_anim=use_anim,
            anim_offset=0.0,
            ignore_leaf_bones=False,
            force_connect_children=False,
            automatic_bone_orientation=True,
        )
        return True
    except Exception as e:
        print(f"  FBX import error ({fbx_path}): {e}")
        return False


def apply_skin_texture(png_path):
    """Apply the skin texture PNG to all mesh materials in the scene."""
    if not os.path.exists(png_path):
        print(f"  WARNING: skin not found: {png_path}")
        return

    img = bpy.data.images.load(png_path, check_existing=False)

    for obj in bpy.data.objects:
        if obj.type != 'MESH':
            continue
        for mat_slot in obj.material_slots:
            mat = mat_slot.material
            if mat is None:
                continue
            mat.use_nodes = True
            nodes = mat.node_tree.nodes
            links = mat.node_tree.links

            # Find or create Image Texture node
            img_node = next((n for n in nodes if n.type == 'TEX_IMAGE'), None)
            if img_node is None:
                img_node = nodes.new('ShaderNodeTexImage')

            img_node.image = img

            # Connect to Principled BSDF base color
            bsdf = next((n for n in nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if bsdf:
                links.new(img_node.outputs['Color'], bsdf.inputs['Base Color'])


def push_anim_to_nla(armature, anim_name):
    """Push the current action on an armature to a new NLA strip."""
    if not armature or not armature.animation_data or not armature.animation_data.action:
        return
    action = armature.animation_data.action
    action.name = anim_name
    track = armature.animation_data.nla_tracks.new()
    track.name = anim_name
    strip = track.strips.new(anim_name, int(action.frame_range[0]), action)
    strip.name = anim_name
    armature.animation_data.action = None   # detach so NLA takes over


def get_armature():
    return next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)


def apply_transforms():
    """Apply all transforms so the GLB is exported with Y-up orientation.
    This bakes the FBX import Z-up->Y-up rotation into the mesh data."""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.select_all(action='DESELECT')


def export_glb(out_path):
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_animations=True,
        export_nla_strips=True,
        export_skins=True,
        export_texcoords=True,
        export_normals=True,
        use_selection=False,
    )



print("=== Kenney FBX → GLB Converter (with animations) ===")

for pack_folder, skin_file, out_name, display_name in CHARACTERS:
    print(f"\n→ Processing {display_name} ({out_name}) ...")

    model_fbx = os.path.join(KENNEY_DIR, pack_folder, 'Model', 'characterMedium.fbx')
    skin_path  = os.path.join(KENNEY_DIR, pack_folder, 'Skins', skin_file)
    out_path   = os.path.join(OUT_DIR, out_name + '.glb')

    # Each pack has same anims folder
    anim_dir = os.path.join(KENNEY_DIR, pack_folder, 'Animations')

    if not os.path.exists(model_fbx):
        print(f"  SKIP: model not found at {model_fbx}")
        continue

    clear_scene()

    # 1. Import base character mesh (includes its own idle animation typically)
    ok = import_fbx(model_fbx, use_anim=True)
    if not ok:
        print(f"  SKIP: could not import {model_fbx}")
        continue

    # 2. Apply skin texture
    apply_skin_texture(skin_path)

    # 3. For each animation FBX, import and push to NLA track
    armature = get_armature()
    if armature:
        # Clear any default action first
        if armature.animation_data and armature.animation_data.action:
            push_anim_to_nla(armature, 'idle_base')

        for anim_name in ANIM_NAMES:
            anim_fbx = os.path.join(anim_dir, f'{anim_name}.fbx')
            if not os.path.exists(anim_fbx):
                print(f"  note: {anim_name}.fbx not found, skipping")
                continue
            import_fbx(anim_fbx, use_anim=True)
            armature = get_armature()  # re-fetch in case import changed selection
            if armature and armature.animation_data and armature.animation_data.action:
                push_anim_to_nla(armature, anim_name)

    # 4. Bake root transform so GLB is exported Y-up (Three.js compatible)
    try:
        apply_transforms()
    except Exception as e:
        print(f"  note: apply_transforms skipped: {e}")

    # 5. Export merged GLB
    export_glb(out_path)
    print(f"  ✓ Saved: {out_path}")


print("\n=== Done! ===")
