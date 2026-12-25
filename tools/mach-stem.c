/* Height of the Mach stem in the channel of the playground shock-reflection-interaction: a finite-volume solution of the plane,
   unsteady Euler equations (gamma = 1.4), marched in time until the shocks stand still. Second order: MUSCL with van Leer's harmonic
   limiter on rho, u, v, p; HLLC fluxes; two-stage Runge-Kutta.
   Channel: inlet height 1, a ramp of horizontal length 1 that starts at X0, then a wall parallel to the inlet flow.
   The run starts from uniform flow with a patch of the state behind a normal shock at the upper wall, so that a Mach reflection forms
   also where a regular one is possible. Prints the height by eight times; UNSTART when the stem reaches the ramp's front corner.
   Build and run:  cc -O3 -march=native -ffast-math mach-stem.c -o mach-stem -lm
                   ./mach-stem M theta_degrees beta_degrees cells_per_height end_time
   tools/mach-stem-table.js runs it for the table STEM in figure.js. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define G 1.4
#define X0 0.3
#define LENGTH 2.6
typedef double Q[4];                                    /* conserved: rho, rho u, rho v, E;  primitive: rho, u, v, p */
static int ni, nj;
#define C(i, j) (((i) + 2) * (nj + 4) + (j) + 2)        /* cells, with two rows of ghost cells on each side */
#define N(i, j) ((i) * (nj + 1) + (j))                  /* nodes and faces */

static void primitive(const Q u, Q p) {
  p[0] = u[0]; p[1] = u[1] / u[0]; p[2] = u[2] / u[0];
  p[3] = fmax(1e-4, (G - 1) * (u[3] - 0.5 * (u[1] * u[1] + u[2] * u[2]) / u[0]));
}
static double limited(double a, double b) { return a * b <= 0 ? 0 : 2 * a * b / (a + b); }
static void reconstruct(const Q a, const Q b, const Q c, const Q d, Q l, Q r) {      /* the states on both sides of the face b|c */
  for (int k = 0; k < 4; k++) { l[k] = b[k] + 0.5 * limited(b[k] - a[k], c[k] - b[k]); r[k] = c[k] - 0.5 * limited(c[k] - b[k], d[k] - c[k]); }
}
static void hllc(const Q l, const Q r, double nx, double ny, double area, Q f) {
  double ul = l[1] * nx + l[2] * ny, ur = r[1] * nx + r[2] * ny, al = sqrt(G * l[3] / l[0]), ar = sqrt(G * r[3] / r[0]);
  double sl = fmin(ul - al, ur - ar), sr = fmax(ul + al, ur + ar);
  double sm = (r[3] - l[3] + l[0] * ul * (sl - ul) - r[0] * ur * (sr - ur)) / (l[0] * (sl - ul) - r[0] * (sr - ur));
  const double *q = sm >= 0 ? l : r; double s = sm >= 0 ? sl : sr, u = sm >= 0 ? ul : ur, p = q[3];
  double E = p / (G - 1) + 0.5 * q[0] * (q[1] * q[1] + q[2] * q[2]);
  Q U = {q[0], q[0] * q[1], q[0] * q[2], E}, F = {q[0] * u, q[0] * q[1] * u + p * nx, q[0] * q[2] * u + p * ny, (E + p) * u};
  if ((sm >= 0 && s < 0) || (sm < 0 && s > 0)) {        /* the star region, not supersonic flow across the face */
    double k = q[0] * (s - u) / (s - sm);
    Q W = {k, k * (q[1] + (sm - u) * nx), k * (q[2] + (sm - u) * ny), k * (E / q[0] + (sm - u) * (sm + p / (q[0] * (s - u))))};
    for (int i = 0; i < 4; i++) F[i] += s * (W[i] - U[i]);
  }
  for (int i = 0; i < 4; i++) f[i] = F[i] * area;
}

int main(int argc, char **argv) {
  if (argc < 6) { fprintf(stderr, "usage: mach-stem M theta beta cells time\n"); return 2; }
  double M = atof(argv[1]), slope = tan(atof(argv[2]) * M_PI / 180), beta = tan(atof(argv[3]) * M_PI / 180), end = atof(argv[5]);
  nj = atoi(argv[4]); ni = (int)(LENGTH * nj + 0.5); double dx = LENGTH / ni;
  int cells = (ni + 4) * (nj + 4), nodes = (ni + 1) * (nj + 1);
  Q *u = calloc(cells, sizeof(Q)), *old = calloc(cells, sizeof(Q)), *p = calloc(cells, sizeof(Q)), *fi = calloc(nodes, sizeof(Q)), *fj = calloc(nodes, sizeof(Q));
  double *y = calloc(nodes, sizeof(double));
  for (int i = 0; i <= ni; i++) { double x = i * dx, h = slope * fmin(1, fmax(0, x - X0)); for (int j = 0; j <= nj; j++) y[N(i, j)] = h + (1 - h) * j / nj; }
  const Q in = {G, M, 0, 1}, U0 = {G, G * M, 0, 1 / (G - 1) + 0.5 * G * M * M};                     /* speed of sound 1, pressure 1 */
  double rn = G * (G + 1) * M * M / (2 + (G - 1) * M * M), pn = 1 + 2 * G / (G + 1) * (M * M - 1), un = G * M / rn;
  const Q U1 = {rn, rn * un, 0, pn / (G - 1) + 0.5 * rn * un * un};
  for (int n = 0; n < cells; n++) memcpy(u[n], U0, sizeof(Q));
  for (int i = 0; i < ni; i++) if (i * dx > X0 + 0.8 / beta && i * dx < X0 + 0.8 / beta + 0.6) for (int j = nj * 65 / 100; j < nj; j++) memcpy(u[C(i, j)], U1, sizeof(Q));

  double t = 0, told = 0;
  while (t < end) {
    double dt = 1e9;
    for (int i = 0; i < ni; i++) for (int j = 0; j < nj; j++) {
      Q w; primitive(u[C(i, j)], w); double a = sqrt(G * w[3] / w[0]), dy = y[N(i, j + 1)] - y[N(i, j)];
      dt = fmin(dt, 0.8 / ((fabs(w[1]) + 1.5 * a) / dx + (fabs(w[2]) + 0.6 * fabs(w[1]) + 1.5 * a) / dy));
    }
    memcpy(old, u, cells * sizeof(Q));
    for (int stage = 0; stage < 2; stage++) {
      for (int i = 0; i < ni; i++) for (int j = 0; j < nj; j++) primitive(u[C(i, j)], p[C(i, j)]);
      for (int j = 0; j < nj; j++) for (int g = 0; g < 2; g++) { memcpy(p[C(-1 - g, j)], in, sizeof(Q)); memcpy(p[C(ni + g, j)], p[C(ni - 1, j)], sizeof(Q)); }
      for (int i = 0; i < ni; i++) for (int top = 0; top < 2; top++) {                              /* slip walls: mirrored states */
        int J = top ? nj : 0; double ty = y[N(i + 1, J)] - y[N(i, J)], l = hypot(dx, ty), nx = -ty / l, ny = dx / l;
        for (int g = 0; g < 2; g++) { double *a = p[C(i, top ? nj - 1 - g : g)], *b = p[C(i, top ? nj + g : -1 - g)], v = a[1] * nx + a[2] * ny; b[0] = a[0]; b[1] = a[1] - 2 * v * nx; b[2] = a[2] - 2 * v * ny; b[3] = a[3]; }
      }
      Q l, r;
      for (int i = 0; i <= ni; i++) for (int j = 0; j < nj; j++) { reconstruct(p[C(i - 2, j)], p[C(i - 1, j)], p[C(i, j)], p[C(i == ni ? i : i + 1, j)], l, r); hllc(l, r, 1, 0, y[N(i, j + 1)] - y[N(i, j)], fi[N(i, j)]); }
      for (int i = 0; i < ni; i++) for (int j = 0; j <= nj; j++) { double ty = y[N(i + 1, j)] - y[N(i, j)], a = hypot(dx, ty); reconstruct(p[C(i, j - 2)], p[C(i, j - 1)], p[C(i, j)], p[C(i, j + 1)], l, r); hllc(l, r, -ty / a, dx / a, a, fj[N(i, j)]); }
      for (int i = 0; i < ni; i++) for (int j = 0; j < nj; j++) {
        double vol = dx * 0.5 * (y[N(i, j + 1)] - y[N(i, j)] + y[N(i + 1, j + 1)] - y[N(i + 1, j)]); double *q = u[C(i, j)], *o = old[C(i, j)];
        for (int k = 0; k < 4; k++) { double z = q[k] - dt / vol * (fi[N(i + 1, j)][k] - fi[N(i, j)][k] + fj[N(i, j + 1)][k] - fj[N(i, j)][k]); q[k] = stage ? 0.5 * (o[k] + z) : z; }
      }
    }
    t += dt;
    if (t > told + end / 8) {
      told = t; double x = LENGTH; for (int i = 0; i < ni; i++) { Q w; primitive(u[C(i, nj - 1)], w); if (w[3] > 1.5) { x = (i + 0.5) * dx; break; } }
      printf("t %.2f stem %.4f\n", t, 1 - (x - X0) * beta); fflush(stdout);       /* the incident shock is straight, so the foot of the stem gives its height */
      if (x < X0 + 0.05) { printf("UNSTART\n"); return 0; }
    }
  }
  return 0;
}
