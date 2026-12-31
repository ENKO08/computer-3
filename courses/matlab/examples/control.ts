// MATLAB examples for Classical Control Systems, tied to the lessons. Each runs as it is in MATLAB
// with the Control System and Symbolic Math Toolboxes (the tests run every one in the lab too).
import type { LabExample } from '../ui/MatlabLab';

export const CONTROL_EXAMPLES: LabExample[] = [
  {
    id: 'ctl-why', lesson: 'f-control', title: 'Open loop against closed loop',
    blurb: 'When the plant gain drifts by 50%, the open-loop output drifts by 50%; the closed loop barely moves.',
    code: String.raw`s = tf('s');
P  = 1/(s + 1);          % plant
P2 = 1.5/(s + 1);        % the same plant after its gain drifts by 50%
K  = 20;                 % controller gain

closed1 = feedback(K*P, 1);
closed2 = feedback(K*P2, 1);
step(P, P2, closed1, closed2, 5)
grid on
legend('open loop', 'open loop, gain +50%', 'closed loop', 'closed loop, gain +50%')`,
  },
  {
    id: 'ctl-complex', lesson: 'f-complex', title: 'Complex numbers',
    blurb: 'abs, angle, products and quotients, and the two numbers drawn in the complex plane.',
    code: String.raw`z1 = 3 + 4i;
z2 = 1 - 2i;
magnitude = abs(z1)
angle_deg = angle(z1)*180/pi
product = z1*z2
quotient = z1/z2

plot(real([z1 z2]), imag([z1 z2]), 'o', 'MarkerSize', 8, 'LineWidth', 1.5)
grid on
axis equal
xlim([-1 5]); ylim([-3 5])
xline(0); yline(0)
text(real(z1) + 0.2, imag(z1), 'z_1 = 3 + 4i')
text(real(z2) + 0.2, imag(z2), 'z_2 = 1 - 2i')
title('Two complex numbers in the plane')`,
  },
  {
    id: 'ctl-roots', lesson: 'f-roots', title: 'Roots of polynomials',
    blurb: 'roots finds where the polynomial is zero; poly rebuilds it; conv multiplies factors.',
    code: String.raw`p = [1 6 11 6];          % s^3 + 6s^2 + 11s + 6
r = roots(p)
back = poly(r)           % the polynomial again, from its roots
q = conv([1 1], [1 2])   % (s + 1)(s + 2)

s = -4:0.01:0.5;
plot(s, polyval(p, s), 'LineWidth', 1.5)
hold on
plot(r, zeros(size(r)), 'ro', 'MarkerSize', 8, 'LineWidth', 1.5)
hold off
grid on
title('p(s) crosses zero at s = -1, -2 and -3')
xlabel('s')`,
  },
  {
    id: 'ctl-ode', lesson: 'f-de', title: 'Solving an ODE with the Laplace transform',
    blurb: 'y″ + 3y′ + 2y = u(t) from rest: Y(s) = 1/(s(s² + 3s + 2)), and ilaplace gives y(t).',
    code: String.raw`syms s t
Y = 1/(s*(s^2 + 3*s + 2));
y = ilaplace(Y)

fplot(y, [0 8], 'LineWidth', 1.5)
grid on
title('y(t) for y'''' + 3y'' + 2y = u(t)')
xlabel('t (s)')`,
  },
  {
    id: 'ctl-laplace', lesson: 'laplace', title: 'Laplace transform pairs',
    blurb: 'laplace and ilaplace check the table entries in both directions.',
    code: String.raw`syms t s
F1 = laplace(t^2)
F2 = laplace(sin(5*t))
F3 = laplace(exp(-2*t)*sin(3*t))
F4 = laplace(t*exp(-4*t))
f3 = ilaplace(F3)        % back to the time function`,
  },
  {
    id: 'ctl-residue', lesson: 'partial-fractions', title: 'Partial fractions with residue',
    blurb: 'residue returns the residues r, the poles p and any direct term k; repeated poles come in order of power.',
    code: String.raw`% G(s) = (s + 5)/(s^3 + 6s^2 + 11s + 6)
num = [1 5];
den = [1 6 11 6];
[r, p, k] = residue(num, den)
% so G(s) = r(1)/(s - p(1)) + r(2)/(s - p(2)) + r(3)/(s - p(3))

% a repeated pole: 1/(s + 1)^2
[r2, p2] = residue(1, conv([1 1], [1 1]))`,
  },
  {
    id: 'ctl-tf', lesson: 'transfer-functions', title: 'Building transfer functions',
    blurb: "tf(num, den) and s = tf('s') give the same model; zpk shows its factors.",
    code: String.raw`% two ways to write G(s) = (2s + 1)/(s^2 + 3s + 2)
G1 = tf([2 1], [1 3 2])
s = tf('s');
G2 = (2*s + 1)/(s^2 + 3*s + 2)

Gz = zpk(G1)                     % zero-pole-gain form
[z, p, k] = zpkdata(G1, 'v')`,
  },
  {
    id: 'ctl-blocks', lesson: 'block-diagrams', title: 'Series, parallel and feedback',
    blurb: 'series, parallel and feedback reduce a block diagram; step shows the result.',
    code: String.raw`s = tf('s');
G1 = 1/(s + 1);
G2 = 5/(s + 4);
H  = 1/(s + 10);

Gs = series(G1, G2)        % G1 followed by G2
Gp = parallel(G1, G2)      % G1 + G2
T  = feedback(Gs, H)       % negative feedback through H
step(T)
grid on`,
  },
  {
    id: 'ctl-mason', lesson: 'signal-flow', title: "Mason's rule against block reduction",
    blurb: 'Two nested loops reduced with feedback, and the same transfer function from Mason’s gain formula.',
    code: String.raw`s = tf('s');
G1 = 10/(s + 1);
G2 = 1/(s + 2);
H2 = 0.5;

% reduce the inner loop first, then the outer unity loop
inner = feedback(G2, H2);
T = feedback(G1*inner, 1)

% Mason: forward path G1*G2, loops -G2*H2 and -G1*G2
Tm = minreal(G1*G2/(1 + G2*H2 + G1*G2))
step(T)
grid on`,
  },
  {
    id: 'ctl-pz', lesson: 'poles-zeros', title: 'Poles, zeros and the final value',
    blurb: 'pole and zero list them, pzmap draws them, and dcgain gives the final value of the step response.',
    code: String.raw`G = tf([1 3], [1 4 13])     % (s + 3)/(s^2 + 4s + 13)
p = pole(G)
z = zero(G)
finalValue = dcgain(G)      % = 3/13, the final value of the step response
pzmap(G)
grid on`,
  },
  {
    id: 'ctl-first', lesson: 'first-order', title: 'First-order step response',
    blurb: 'K/(τs + 1) reaches 63.2% of K after one time constant.',
    code: String.raw`K = 2;
tau = 0.5;
G = tf(K, [tau 1]);
[y, t] = step(G);

plot(t, y, 'LineWidth', 1.5)
hold on
plot(tau, 0.632*K, 'ro', 'MarkerFaceColor', 'r')
yline(K, '--')
hold off
grid on
title('Time constant \tau = 0.5 s: y(\tau) = 0.632 K')
xlabel('Time (seconds)'); ylabel('Amplitude')`,
  },
  {
    id: 'ctl-second', lesson: 'second-order', title: 'Damping ratio and the step response',
    blurb: 'Five values of ζ with ωn fixed: less damping, more overshoot and ringing.',
    code: String.raw`wn = 2;
hold on
for zeta = [0.1 0.3 0.5 0.7 1]
    G = tf(wn^2, [1 2*zeta*wn wn^2]);
    step(G, 8)
end
hold off
grid on
legend('\zeta = 0.1', '\zeta = 0.3', '\zeta = 0.5', '\zeta = 0.7', '\zeta = 1')
title('Step responses for \omega_n = 2 rad/s')`,
  },
  {
    id: 'ctl-splane', lesson: 's-plane', title: 'Pole position and the response',
    blurb: 'Moving a pole pair left makes the response decay faster; moving it up makes it oscillate faster.',
    code: String.raw`s = tf('s');
G1 = 1/((s + 0.5)^2 + 4);    % slow decay
G2 = 1/((s + 2)^2 + 4);      % faster decay, same frequency
G3 = 1/((s + 0.5)^2 + 25);   % faster oscillation

subplot(1,2,1)
pzmap(G1, G2, G3)
subplot(1,2,2)
impulse(G1, G2, G3, 8)
legend('G_1', 'G_2', 'G_3')`,
  },
  {
    id: 'ctl-specs', lesson: 'specs', title: 'Time-domain specifications',
    blurb: 'stepinfo measures the response; the formulas for ζ and ωn predict the same overshoot and peak time.',
    code: String.raw`G = tf(25, [1 6 25]);        % wn = 5, zeta = 0.6
S = stepinfo(G)

zeta = 0.6; wn = 5;
Mp = 100*exp(-pi*zeta/sqrt(1 - zeta^2))   % percent overshoot
Tp = pi/(wn*sqrt(1 - zeta^2))             % peak time
Ts = 4/(zeta*wn)                          % 2% settling time estimate
step(G)
grid on`,
  },
  {
    id: 'ctl-region', lesson: 'design-region', title: 'The allowable region with sgrid',
    blurb: 'sgrid(ζ, ωn) draws the damping line and the natural-frequency circle on a root locus.',
    code: String.raw`% requirements: zeta >= 0.5 and wn >= 2 rad/s
G = tf(1, [1 3 0]);
rlocus(G)
sgrid(0.5, 2)
title('Root locus with the \zeta = 0.5 line and the \omega_n = 2 circle')`,
  },
  {
    id: 'ctl-dominant', lesson: 'dominant-poles', title: 'Dominant poles',
    blurb: 'A third pole ten times further left hardly changes the step response, so the pair dominates.',
    code: String.raw`G2 = tf(4, [1 2 4]);                  % the dominant pair
G3 = tf(40, conv([1 2 4], [1 10]));   % plus a pole at s = -10, same DC gain
step(G2, G3)
grid on
legend('second order', 'with a pole at -10')
p3 = pole(G3)`,
  },
  {
    id: 'ctl-stability', lesson: 'stability', title: 'Stable and unstable',
    blurb: 'isstable checks the poles; the impulse response decays for left-half-plane poles and grows otherwise.',
    code: String.raw`Gs = tf(1, [1 2 5]);      % poles -1 +/- 2i
Gu = tf(1, [1 -0.5 4]);   % poles 0.25 +/- 1.98i
stableA = isstable(Gs)
stableB = isstable(Gu)

subplot(2,1,1); impulse(Gs, 10); title('Poles in the left half-plane: decays')
subplot(2,1,2); impulse(Gu, 10); title('Poles in the right half-plane: grows')`,
  },
  {
    id: 'ctl-routh', lesson: 'routh', title: 'Checking Routh with roots',
    blurb: 'For s³ + 2s² + 3s + K, Routh gives stability for 0 < K < 6; the roots agree.',
    code: String.raw`for K = [2 6 10]
    r = roots([1 2 3 K]);
    fprintf('K = %2d: largest real part = %8.4f\n', K, max(real(r)));
end

% the same loop: unity feedback around G = 1/(s(s^2 + 2s + 3))
G = tf(1, [1 2 3 0]);
rlocus(G)
grid on`,
  },
  {
    id: 'ctl-routh0', lesson: 'routh-special', title: 'A row of zeros',
    blurb: 's⁵ + 2s⁴ + 2s³ + 4s² + s + 2 gives a zero row; the auxiliary polynomial holds the roots on the jω axis.',
    code: String.raw`p = [1 2 2 4 1 2];
r = roots(p)
% auxiliary polynomial from the row above the zeros: 2s^4 + 4s^2 + 2
aux = roots([2 0 4 0 2])
pzmap(tf(1, p))
grid on`,
  },
  {
    id: 'ctl-sse', lesson: 'sse', title: 'Steady-state error to a ramp',
    blurb: 'A type-1 loop follows a ramp with a constant lag of 1/Kv; lsim simulates the ramp input.',
    code: String.raw`s = tf('s');
G = 10/(s*(s + 2));        % type 1, Kv = 5
T = feedback(G, 1);
t = 0:0.01:10;
r = t;                     % ramp input
y = lsim(T, r, t);
e_final = r(end) - y(end)

plot(t, r, '--', t, y, 'LineWidth', 1.5)
grid on
legend('ramp input r(t) = t', 'output y(t)')
title('The output lags the ramp by 1/K_v = 0.2')
xlabel('Time (seconds)')`,
  },
  {
    id: 'ctl-constants', lesson: 'error-constants', title: 'Static error constants',
    blurb: 'Kp, Kv and Ka are DC gains of G, sG and s²G; minreal cancels the s factors first.',
    code: String.raw`s = tf('s');
G = 20*(s + 3)/(s*(s + 4)*(s + 6));     % type 1

Kp = dcgain(G)                % Inf for a type-1 system
Kv = dcgain(minreal(s*G))     % 20*3/(4*6) = 2.5
Ka = dcgain(minreal(s^2*G))   % 0
ess_step = 1/(1 + Kp)
ess_ramp = 1/Kv`,
  },
  {
    id: 'ctl-disturbance', lesson: 'disturbance-sensitivity', title: 'Rejecting a disturbance',
    blurb: 'With a step disturbance at the plant input, Y/D = P/(1 + KP): more gain, less effect.',
    code: String.raw`s = tf('s');
P = 1/(s + 1);
hold on
for K = [1 5 20]
    Tyd = feedback(P, K);     % from the disturbance to the output
    step(Tyd, 5)
end
hold off
grid on
legend('K = 1', 'K = 5', 'K = 20')
title('Higher gain shrinks the effect of a step disturbance')`,
  },
  {
    id: 'ctl-rlocus', lesson: 'root-locus', title: 'Root locus and the gain at a point',
    blurb: 'Point at the locus to read the gain, damping and overshoot there; pole(feedback(K*G, 1)) gives the poles for one K.',
    code: String.raw`s = tf('s');
G = (s + 4)/(s*(s + 1)*(s + 2));
rlocus(G)
grid on

K = 3;
p = pole(feedback(K*G, 1))     % closed-loop poles for K = 3`,
  },
  {
    id: 'ctl-rlocus4', lesson: 'root-locus-examples', title: 'Four root loci',
    blurb: 'How zeros and extra poles bend the locus, in one figure.',
    code: String.raw`s = tf('s');
subplot(2,2,1); rlocus(1/(s*(s + 2)));               title('1/(s(s+2))')
subplot(2,2,2); rlocus((s + 3)/(s*(s + 1)));         title('(s+3)/(s(s+1))')
subplot(2,2,3); rlocus(1/(s*(s + 1)*(s + 4)));       title('1/(s(s+1)(s+4))')
subplot(2,2,4); rlocus(1/((s + 1)*(s^2 + 2*s + 5))); title('1/((s+1)(s^2+2s+5))')`,
  },
  {
    id: 'ctl-lead', lesson: 'compensation', title: 'Lead compensation',
    blurb: 'A lead network speeds the loop up and cuts the overshoot; stepinfo measures both.',
    code: String.raw`s = tf('s');
G = 4/(s*(s + 2));
C = 2.2*(s + 2.5)/(s + 6.1);    % lead: the zero sits closer to the origin than the pole

T0 = feedback(G, 1);
T1 = feedback(C*G, 1);
step(T0, T1, 4)
grid on
legend('uncompensated', 'with lead')

S0 = stepinfo(T0);
S1 = stepinfo(T1);
fprintf('Overshoot:     %5.1f%%  ->  %5.1f%%\n', S0.Overshoot, S1.Overshoot)
fprintf('Settling time: %5.2f s  ->  %5.2f s\n', S0.SettlingTime, S1.SettlingTime)`,
  },
  {
    id: 'ctl-margin', lesson: 'compensation', title: 'Bode plot and stability margins',
    blurb: 'margin marks the gain and phase margins on the Bode plot; with outputs it returns them as numbers.',
    code: String.raw`s = tf('s');
G = 10/(s*(s + 1)*(s + 5));
margin(G)
grid on
[Gm, Pm, Wcg, Wcp] = margin(G)
GmdB = 20*log10(Gm)`,
  },
];
