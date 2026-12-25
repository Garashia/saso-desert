"""Rebuild the two camel meshes from the repository root with python tools/sculpt.py."""
import numpy as np
import trimesh
from skimage.measure import marching_cubes

def start(low, high, res):
    global x, y, z, field, origin, step
    origin = np.array(low)
    step = res
    x, y, z = [k.astype('f') for k in np.ogrid[tuple((slice(a, b, res) for a, b in zip(low, high)))]]
    field = np.full((x.size, y.size, z.size), 10, dtype='f')

def oval(a, b, c, r, s, t, k=0.032, roll=0, pitch=0, carve=False):
    """Blend an ellipsoid into the current distance field or carve out a recess."""
    global field
    X = x - a
    Y = y - b
    Z = z - c
    X, Y = (np.cos(roll) * X + np.sin(roll) * Y, -np.sin(roll) * X + np.cos(roll) * Y)
    Y, Z = (np.cos(pitch) * Y + np.sin(pitch) * Z, -np.sin(pitch) * Y + np.cos(pitch) * Z)
    distance = (np.sqrt((X / r) ** 2 + (Y / s) ** 2 + (Z / t) ** 2) - 1) * min(r, s, t)
    sign = -1 if carve else 1
    d = field * sign
    field = sign * (np.minimum(distance, d) - np.maximum(k - np.abs(distance - d), 0) ** 2 / (4 * k))

def output(file, faces):
    """Write a uint32 vertex count followed by XYZ in 0.1 mm units and triangle indices."""
    v, f, _, _ = marching_cubes(field, 0, gradient_direction='ascent')
    m = trimesh.Trimesh(vertices=v * step + origin, faces=f).simplify_quadric_decimation(face_count=faces)
    m.fix_normals()
    if m.volume < 0:
        m.invert()
    assert len(m.vertices) < 65536 and np.abs(m.vertices).max() < 3.2767
    print(file, m.volume, len(m.vertices))
    with open('public/' + file + '.bin', 'wb') as b:
        np.asarray([len(m.vertices)], dtype='<u4').tofile(b)
        np.rint(m.vertices * 10000).astype('<i2').tofile(b)
        m.faces.astype('<u2').tofile(b)


if __name__ == "__main__":
    start([-0.25, -0.26, -0.6], [0.25, 0.26, 0.27], 0.004)
    oval(0, 0.015, 0, 0.147, 0.166, 0.181)
    oval(0, -0.004, -0.191, 0.111, 0.117, 0.257, pitch=-0.22)
    oval(0, -0.068, -0.326, 0.124, 0.088, 0.146)
    for i in (-1, 1):
        oval(0.091 * i, -0.006, -0.049, 0.071, 0.111, 0.132)
        oval(0.108 * i, 0.105, -0.074, 0.067, 0.048, 0.075, 0.021, roll=i * 0.16, pitch=0.43)
        oval(0.048 * i, -0.103, -0.413, 0.079, 0.068, 0.074, 0.009, roll=-i * 0.3)
        oval(0.091 * i, -0.059, -0.393, 0.048, 0.047, 0.068, 0.019)
        oval(0.095 * i, -0.045, -0.45, 0.017, 0.034, 0.05, 0.006, roll=i * 0.64, pitch=0.25, carve=True)
        oval(0.135 * i, 0.058, -0.12, 0.057, 0.047, 0.059, 0.009, carve=True)
    oval(0, -0.113, -0.22, 0.097, 0.035, 0.175, 0.018, pitch=-0.05)
    output('head', 11000)
    start([-0.7, 0.74, -1.29], [0.7, 2.67, 1.34], 0.015)
    oval(0, 1.48, 0, 0.476, 0.572, 1.02)
    oval(0, 1.44, -0.685, 0.379, 0.505, 0.408, 0.143)
    oval(0, 1.55, 0.72, 0.41, 0.459, 0.417, 0.118)
    oval(0, 1.947, 0.19, 0.34, 0.445, 0.584, 0.16, pitch=0.094)
    oval(0, 2.23, 0.215, 0.23, 0.241, 0.323, 0.089, pitch=0.17)
    for i in [-1, 1]:
        oval(i * 0.238, 1.37, -0.65, 0.179, 0.407, 0.287, 0.09, pitch=0.13)
        oval(i * 0.253, 1.316, 0.695, 0.218, 0.445, 0.305, 0.084, pitch=-0.27)
    output('body', 5200)
