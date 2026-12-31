// MATLAB examples for TE 385 Signals and Systems, one or more per lesson. Each runs as it is in
// MATLAB (the tests run every one in the lab's engine too).
import type { LabExample } from '../ui/MatlabLab';

export const SIGNAL_EXAMPLES: LabExample[] = [
  {
    id: 'sig-ct-dt', lesson: 'signals', title: 'Continuous and discrete signals',
    blurb: 'plot joins the points into a curve for x(t); stem shows each sample of x[n] on its own.',
    code: String.raw`% A continuous-time signal exists for every t;
% a discrete-time signal only at the integers n.
t = -1:0.01:3;
x = exp(-t).*cos(2*pi*t);
n = -4:12;
xn = 0.8.^n .* (n >= 0);

subplot(2,1,1)
plot(t, x, 'LineWidth', 1.5)
grid on
title('x(t) = e^{-t} cos(2\pi t)')
xlabel('t (s)')

subplot(2,1,2)
stem(n, xn, 'filled')
grid on
title('x[n] = (0.8)^n u[n]')
xlabel('n')`,
  },
  {
    id: 'sig-period', lesson: 'periodic', title: 'The period of a sum of sinusoids',
    blurb: 'Periods 3 s and 4 s: the sum repeats after their least common multiple, 12 s.',
    code: String.raw`% x(t) = cos(2*pi*t/3) + sin(2*pi*t/4) has parts with periods 3 and 4.
t = 0:0.01:36;
x = cos(2*pi*t/3) + sin(2*pi*t/4);
T = lcm(3, 4)

plot(t, x, 'LineWidth', 1.2)
hold on
xline([T 2*T], 'r--')
hold off
grid on
xlabel('t (s)'); ylabel('x(t)')
title('The pattern repeats every T = 12 s')`,
  },
  {
    id: 'sig-energy', lesson: 'energy', title: 'Energy and power',
    blurb: 'trapz adds up |x(t)|² numerically; int gives the exact energy; a sinusoid has power A²/2.',
    code: String.raw`% Energy of x(t) = e^{-2t} u(t): E = integral of |x(t)|^2 = 1/4
t = 0:0.001:10;
x = exp(-2*t);
E_numeric = trapz(t, abs(x).^2)

syms tt
E_exact = int(exp(-2*tt)^2, tt, 0, Inf)

% average power of A cos(2 pi t / T0) over one period is A^2/2
A = 3; T0 = 1;
t2 = 0:0.001:T0;
P = trapz(t2, (A*cos(2*pi*t2/T0)).^2)/T0

plot(t, x.^2, 'LineWidth', 1.5)
grid on
xlim([0 3])
title('|x(t)|^2: the area under the curve is the energy')
xlabel('t (s)')`,
  },
  {
    id: 'sig-elementary', lesson: 'elementary', title: 'Step, ramp, pulse and exponential',
    blurb: 'The elementary signals written as MATLAB expressions in t, four subplots in one figure.',
    code: String.raw`t = -2:0.001:4;
u = double(t >= 0);           % unit step
r = t.*(t >= 0);              % unit ramp
p = double(abs(t) <= 0.5);    % rectangular pulse
e = exp(-t).*u;               % decaying exponential

subplot(2,2,1); plot(t, u, 'LineWidth', 1.5); grid on; title('u(t)'); ylim([-0.2 1.2])
subplot(2,2,2); plot(t, r, 'LineWidth', 1.5); grid on; title('r(t)')
subplot(2,2,3); plot(t, p, 'LineWidth', 1.5); grid on; title('rect(t)'); ylim([-0.2 1.2])
subplot(2,2,4); plot(t, e, 'LineWidth', 1.5); grid on; title('e^{-t}u(t)')`,
  },
  {
    id: 'sig-ops', lesson: 'operations', title: 'Shift, scale and reverse',
    blurb: 'Write x as an anonymous function, then x(t − 2), x(2t) and x(−t) are one call each.',
    code: String.raw`% x(t) rises from 0 to 1 over 0 <= t < 1
x = @(t) t.*(t >= 0 & t < 1);
t = -3:0.001:4;

subplot(2,2,1); plot(t, x(t), 'LineWidth', 1.5); grid on; title('x(t)')
subplot(2,2,2); plot(t, x(t - 2), 'LineWidth', 1.5); grid on; title('x(t - 2): delayed by 2')
subplot(2,2,3); plot(t, x(2*t), 'LineWidth', 1.5); grid on; title('x(2t): compressed')
subplot(2,2,4); plot(t, x(-t), 'LineWidth', 1.5); grid on; title('x(-t): reversed')`,
  },
  {
    id: 'sig-linear', lesson: 'systems', title: 'Testing a system for linearity',
    blurb: 'Compare T{2x₁ + 3x₂} with 2T{x₁} + 3T{x₂}. Change T to 3*x or x + 1 and run again.',
    code: String.raw`% A system is linear if T{a x1 + b x2} = a T{x1} + b T{x2}.
t = 0:0.01:2;
x1 = sin(2*pi*t);
x2 = t;
T = @(x) x.^2;               % try 3*x, or x + 1

lhs = T(2*x1 + 3*x2);
rhs = 2*T(x1) + 3*T(x2);
maxDifference = max(abs(lhs - rhs))

plot(t, lhs, t, rhs, '--', 'LineWidth', 1.5)
grid on
legend('T\{2x_1 + 3x_2\}', '2T\{x_1\} + 3T\{x_2\}')
title('y = x^2 fails the test: the two curves differ')
xlabel('t')`,
  },
  {
    id: 'sig-conv', lesson: 'convolution', title: 'Convolution with conv',
    blurb: 'Two width-1 pulses convolve to a triangle (conv times dt approximates the integral); [1 2 3] * [1 1] = [1 3 5 3].',
    code: String.raw`dt = 0.01;
t = 0:dt:2;
x = double(t <= 1);              % pulse of width 1
h = double(t <= 1);
y = conv(x, h)*dt;               % approximates the convolution integral
ty = (0:numel(y)-1)*dt;

subplot(2,1,1)
plot(ty, y, 'LineWidth', 1.5); grid on
title('Two width-1 pulses convolve to a triangle'); xlabel('t')

xn = [1 2 3];
hn = [1 1];
yn = conv(xn, hn)
subplot(2,1,2)
stem(0:numel(yn)-1, yn, 'filled'); grid on
title('[1 2 3] * [1 1] = [1 3 5 3]'); xlabel('n')`,
  },
  {
    id: 'sig-filter', lesson: 'difference', title: 'Solving a difference equation with filter',
    blurb: 'y[n] − 0.5y[n−1] = x[n] becomes b = 1, a = [1 −0.5]; filter gives the impulse and step responses.',
    code: String.raw`% y[n] - 0.5 y[n-1] = x[n]
b = 1;
a = [1 -0.5];
n = 0:15;
h = filter(b, a, double(n == 0));   % impulse response, (0.5)^n
s = filter(b, a, ones(size(n)));    % step response

subplot(2,1,1); stem(n, h, 'filled'); grid on; title('Impulse response h[n] = (0.5)^n')
subplot(2,1,2); stem(n, s, 'filled'); grid on; title('Step response, settling at 1/(1 - 0.5) = 2')
xlabel('n')`,
  },
  {
    id: 'sig-freqz', lesson: 'difference', title: 'Frequency response with freqz',
    blurb: 'A three-point moving average passes low frequencies and blocks 2π/3; freqz draws its magnitude and phase.',
    code: String.raw`% y[n] = (x[n] + x[n-1] + x[n-2])/3
b = [1 1 1]/3;
a = 1;
freqz(b, a)`,
  },
  {
    id: 'sig-fseries', lesson: 'fseries', title: 'Fourier series of a square wave',
    blurb: 'Add odd harmonics one loop at a time; the overshoot that stays near each jump is the Gibbs effect.',
    code: String.raw`% square wave of period 1: x(t) = (4/pi) * sum over odd k of sin(2 pi k t)/k
t = 0:0.001:2;
x = square(2*pi*t);
plot(t, x, 'k', 'LineWidth', 1)
hold on
for N = [1 5 25]
    xN = zeros(size(t));
    for k = 1:2:N
        xN = xN + (4/pi)*sin(2*pi*k*t)/k;
    end
    plot(t, xN, 'LineWidth', 1.2)
end
hold off
grid on
legend('square wave', 'N = 1', 'N = 5', 'N = 25')
title('Partial sums of the Fourier series')
xlabel('t (s)')`,
  },
  {
    id: 'sig-spectrum', lesson: 'spectra', title: 'Line spectrum of a pulse train',
    blurb: 'For width τ and period T₀, c_k = (τ/T₀) sinc(kτ/T₀): a sinc envelope with zeros every T₀/τ harmonics.',
    code: String.raw`T0 = 1;        % period
tau = 0.25;    % pulse width
k = -12:12;
ck = (tau/T0)*sinc(k*tau/T0);

stem(k, abs(ck), 'filled')
grid on
xlabel('k (harmonic number)'); ylabel('|c_k|')
title('|c_k| has a sinc envelope, with zeros at k = 4, 8, 12')`,
  },
  {
    id: 'sig-ft', lesson: 'ftransform', title: 'Fourier transform of a pulse, by FFT',
    blurb: 'An FFT of the sampled pulse, scaled by dt and centred with fftshift, matches the exact transform sinc(f).',
    code: String.raw`% rect(t) of width 1 has the transform X(f) = sinc(f)
dt = 0.01;
t = -8:dt:8-dt;
x = double(abs(t) <= 0.5);
N = numel(t);
X = fftshift(fft(x))*dt;            % approximates the integral
f = (-N/2:N/2-1)/(N*dt);            % frequency axis in Hz

plot(f, abs(X), 'LineWidth', 1.5)
hold on
plot(f, abs(sinc(f)), '--', 'LineWidth', 1.2)
hold off
xlim([-5 5]); grid on
legend('|FFT| \cdot dt', '|sinc(f)|')
xlabel('f (Hz)'); title('|X(f)| of a width-1 pulse')`,
  },
  {
    id: 'sig-fourier-sym', lesson: 'ftransform', title: 'Fourier transforms with fourier',
    blurb: 'The Symbolic Math Toolbox gives X(ω) directly; for a causal exponential it is 1/(a + jω).',
    code: String.raw`syms t w
X1 = fourier(exp(-2*t)*heaviside(t))
X2 = fourier(exp(-3*abs(t)))
X3 = fourier(dirac(t - 1))

fplot(abs(1/(2 + 1i*w)), [-10 10], 'LineWidth', 1.5)
grid on
title('|X_1(\omega)| = 1/\surd(4 + \omega^2)')
xlabel('\omega (rad/s)')`,
  },
  {
    id: 'sig-laplace', lesson: 'laplace', title: 'Laplace transforms and pole-zero plots',
    blurb: 'laplace gives each transform; pzmap shows the poles (×) and zeros (o) of a rational one.',
    code: String.raw`syms t s
F1 = laplace(exp(-2*t))
F2 = laplace(t*exp(-3*t))
F3 = laplace(exp(-t)*cos(2*t))
F4 = laplace(heaviside(t - 1))

% poles and zeros of X(s) = (s + 1)/(s^2 + 2s + 5)
G = tf([1 1], [1 2 5]);
pzmap(G)
grid on`,
  },
  {
    id: 'sig-ilaplace', lesson: 'ilaplace', title: 'Inverse Laplace by partial fractions',
    blurb: 'residue gives the partial fractions; ilaplace gives x(t); fplot draws it.',
    code: String.raw`% X(s) = (s + 3)/(s^2 + 3s + 2) = 2/(s + 1) - 1/(s + 2)
[r, p, k] = residue([1 3], [1 3 2])

syms s t
x = ilaplace((s + 3)/(s^2 + 3*s + 2))

fplot(x, [0 6], 'LineWidth', 1.5)
grid on
title('x(t) = 2e^{-t} - e^{-2t}')
xlabel('t (s)')`,
  },
  {
    id: 'sig-ztrans', lesson: 'ztransform', title: 'z-transforms and zplane',
    blurb: 'ztrans gives X(z); zplane plots the poles and zeros of H(z) against the unit circle.',
    code: String.raw`syms n z
X1 = ztrans(0.5^n)
X2 = ztrans(n*0.5^n)

% H(z) = (1 - 0.5 z^-1)/(1 - 1.2 z^-1 + 0.72 z^-2)
b = [1 -0.5];
a = [1 -1.2 0.72];
zplane(b, a)
title('Poles inside the unit circle: a stable system')`,
  },
  {
    id: 'sig-iztrans', lesson: 'zinverse', title: 'Inverse z-transform',
    blurb: 'residuez splits X(z) in powers of z⁻¹; iztrans gives the sequence; impz checks it sample by sample.',
    code: String.raw`% X(z) = 1/(1 - 1.5 z^-1 + 0.5 z^-2)  gives  x[n] = 2 - (0.5)^n
[r, p, k] = residuez(1, [1 -1.5 0.5])

syms z n
x = iztrans(z^2/(z^2 - 1.5*z + 0.5))

nn = 0:10;
xn = impz(1, [1 -1.5 0.5], 11);
stem(nn, xn, 'filled')
grid on
title('x[n] = 2 - (0.5)^n, rising towards 2')
xlabel('n')`,
  },
];
