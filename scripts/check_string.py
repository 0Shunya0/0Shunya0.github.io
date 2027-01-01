"""Independent check of lib/physics.ts on 8 sites.

    node --experimental-strip-types scripts/string-data.mts string-raw.json
    python scripts/check_string.py string-raw.json

Builds the full 256 x 256 Hamiltonian from Kronecker products, diagonalizes it,
and compares every link field and site charge with the browser code.
"""
import json
import sys

import numpy as np

N, m, J = 8, 0.5, 0.3
Z = np.diag([1.0, -1.0])
UP = np.array([[0.0, 1.0], [0.0, 0.0]])


def op(a, site):
    out = np.eye(1)
    for k in range(N):
        out = np.kron(out, a if k == site else np.eye(2))
    return out


one = np.eye(2**N)
q = [(op(Z, n - 1) + (-1) ** n * one) / 2 for n in range(1, N + 1)]
L = [sum(q[:n]) for n in range(1, N)]
H = sum(m / 2 * (-1) ** n * op(Z, n - 1) for n in range(1, N + 1)) + sum(J * l @ l for l in L)
for n in range(N - 1):
    hop = op(UP, n) @ op(UP.T, n + 1)
    H = H + hop + hop.T

bits = [k % 2 for k in range(N)]  # 0 is spin up
for site in (1, 6):  # particle and antiparticle
    bits[site] ^= 1
psi = np.zeros(2**N, complex)
psi[int("".join(map(str, bits)), 2)] = 1

w, V = np.linalg.eigh(H)
c = V.T @ psi
exact = []
for t in range(11):
    p = np.abs(V @ (np.exp(-1j * w * t) * c)) ** 2
    exact.append([p @ np.diag(a) for a in L + q])

raw = json.load(open(sys.argv[1]))
for dt, rows in zip(raw["dts"], raw["raw"]):
    print(f"dt = {dt:<7} largest error = {np.abs(np.array(rows) - exact).max():.3g}")
