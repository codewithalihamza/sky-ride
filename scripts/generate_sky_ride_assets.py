"""Create the editable Sky Ride character and board and export glTF from Blender.

Run with: blender --background --python scripts/generate_sky_ride_assets.py
Output: src/assets/sky-ride-rider.glb

All shapes, materials, rig bones, and actions are original procedural content.
No external textures, models, or copyrighted character likenesses are used.
"""
import math
import os
import bpy
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT = os.path.join(ROOT, "src", "assets", "sky-ride-rider.glb")

def material(name, color, metallic=0.0, roughness=0.4, emission=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if emission:
        shader.inputs["Emission Color"].default_value = (*color, 1.0)
        shader.inputs["Emission Strength"].default_value = emission
    return mat

def smooth_part(name, location, scale, mat, parent=None, segments=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=12, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = True
    if parent:
        obj.parent = parent
        obj.matrix_parent_inverse = parent.matrix_world.inverted()
    return obj

def bone(bones, name, head, tail, parent=None):
    item = bones.new(name)
    item.head = head
    item.tail = tail
    if parent:
        item.parent = bones[parent]
    return item

def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    black = material("Carbon weave • midnight", (0.025, 0.045, 0.075), 0.35, 0.3)
    orange = material("Solar orange", (0.95, 0.2, 0.045), 0.28, 0.28)
    blue = material("Ion blue hair", (0.012, 0.18, 0.72), 0.2, 0.24)
    skin = material("Warm skin", (0.7, 0.34, 0.19), 0.0, 0.55)
    white = material("Ceramic gloves and shoes", (0.86, 0.89, 0.84), 0.12, 0.27)
    teal = material("Board turquoise", (0.015, 0.61, 0.62), 0.58, 0.22)
    glow = material("Flux core", (0.11, 0.95, 0.88), 0.18, 0.2, 4.0)
    gold = material("Thruster rims", (0.95, 0.38, 0.06), 0.8, 0.22, 0.7)

    bpy.ops.object.armature_add(location=(0, 0, 0))
    rig = bpy.context.object
    rig.name = "Rider • Zephyr"
    arm = rig.data
    arm.name = "Zephyr articulated rig"
    bpy.ops.object.mode_set(mode="EDIT")
    root = arm.edit_bones[0]
    root.name = "root"
    root.head, root.tail = (0, 0, 0), (0, 0, 0.35)
    specs = [
        ("pelvis", (0, 0, 0.65), (0, 0, 1.0), "root"),
        ("spine", (0, 0, 1.0), (0, 0, 1.75), "pelvis"),
        ("neck", (0, 0, 1.75), (0, 0, 2.05), "spine"),
        ("head", (0, 0, 2.05), (0, 0, 2.65), "neck"),
        ("arm.L", (-0.38, 0, 1.65), (-0.68, 0, 1.05), "spine"),
        ("arm.R", (0.38, 0, 1.65), (0.68, 0, 1.05), "spine"),
        ("leg.L", (-0.2, 0, 0.95), (-0.24, 0, 0.35), "pelvis"),
        ("leg.R", (0.2, 0, 0.95), (0.24, 0, 0.35), "pelvis"),
    ]
    edits = {"root": root}
    for name, head, tail, parent in specs:
        edits[name] = bone(arm.edit_bones, name, head, tail, edits[parent])
    bpy.ops.object.mode_set(mode="OBJECT")

    parts = []
    parts.append(smooth_part("Tailored flight jacket", (0, 0, 1.36), (0.43, 0.3, 0.58), black))
    parts.append(smooth_part("Orange chest stripe", (0, -0.275, 1.38), (0.07, 0.045, 0.4), orange))
    parts.append(smooth_part("Head", (0, 0, 2.22), (0.34, 0.3, 0.4), skin))
    parts.append(smooth_part("Swept crest base", (0, 0.08, 2.49), (0.38, 0.37, 0.22), blue))
    for i in range(5):
        x = (i - 2) * 0.13
        parts.append(smooth_part("Swept blue hair lock", (x, 0.22, 2.58 + (2 - abs(i - 2)) * 0.025), (0.105, 0.35, 0.11), blue))
    for x in (-0.14, 0.14):
        parts.append(smooth_part("Eye", (x, -0.275, 2.28), (0.1, 0.055, 0.14), white))
        parts.append(smooth_part("Iris", (x, -0.325, 2.27), (0.045, 0.025, 0.07), black))
        parts.append(smooth_part("Glove", (x * 3.4, 0, 0.94), (0.16, 0.14, 0.16), white))
        parts.append(smooth_part("Aerodynamic sneaker", (x * 1.7, -0.02, 0.24), (0.2, 0.37, 0.14), white))
        parts.append(smooth_part("Orange sneaker sole", (x * 1.7, -0.02, 0.12), (0.21, 0.38, 0.055), orange))
        parts.append(smooth_part("Racing leg", (x * 1.7, 0, 0.67), (0.14, 0.17, 0.38), black))

    # Board has an aerodynamic elongated profile, edge trim, undercarriage and core.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.02))
    deck = bpy.context.object
    deck.name = "Zephyr • aerodynamic hoverboard"
    deck.dimensions = (1.25, 0.18, 2.5)
    deck.data.materials.append(teal)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = deck.modifiers.new("Sculpted board edge", "BEVEL")
    bevel.width, bevel.segments = 0.32, 5
    deck.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    parts.append(deck)
    parts.append(smooth_part("Glowing energy core", (0, -0.18, 0.04), (0.2, 0.2, 0.2), glow))
    for x in (-0.48, 0.48):
        parts.append(smooth_part("Thruster housing", (x, -0.13, -0.75), (0.18, 0.16, 0.24), gold))
        parts.append(smooth_part("Ion jet", (x, -0.18, -1.2), (0.11, 0.13, 0.65), glow))

    for obj in parts:
        if obj.name.startswith("Ion jet") or obj.name.startswith("Thruster") or obj.name.startswith("Zephyr") or obj.name.startswith("Glowing"):
            continue
        obj.parent = rig
        obj.matrix_parent_inverse = rig.matrix_world.inverted()
        group_name = "head" if obj.name in ("Head", "Swept crest base", "Swept blue hair lock", "Eye", "Iris") else ("spine" if "jacket" in obj.name or "stripe" in obj.name else "pelvis")
        if group_name in rig.pose.bones:
            obj.parent_type = "BONE"
            obj.parent_bone = group_name
    deck.parent = rig
    deck.parent_type = "BONE"
    deck.parent_bone = "root"

    for name in ("idle", "hoverboarding", "running", "left_lean", "right_lean", "jump", "land", "duck", "gravity_switch", "collision", "victory"):
        action = bpy.data.actions.new(name)
        rig.animation_data_create()
        rig.animation_data.action = action
        pose = rig.pose.bones.get("spine")
        if pose:
            pose.rotation_mode = "XYZ"
            for frame, tilt in ((1, 0.0), (12, 0.06 if name in ("hoverboarding", "idle") else 0.18), (24, 0.0)):
                pose.rotation_euler[1] = tilt
                pose.keyframe_insert(data_path="rotation_euler", index=1, frame=frame, group="spine")
        action.use_fake_user = True
    rig.animation_data.action = bpy.data.actions.get("hoverboarding")
    bpy.context.scene.render.fps = 30
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=OUTPUT, export_format="GLB", export_animations=True, export_skins=True, export_apply=True)
    print("Exported original Sky Ride character asset:", OUTPUT)

if __name__ == "__main__":
    main()
