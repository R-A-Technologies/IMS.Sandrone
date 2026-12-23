// ========================================
// IMPORTS
// ========================================

import { Router } from 'express';

import crypto from 'node:crypto';

import { sendSystemEmail } from '../utils/mailer.js';

const router = Router();

// ========================================
// EMAIL OTP VERIFICATION
// ========================================

function registrationOtp(send, now = Date.now) {

  // Temporary OTP storage

  const pending = new Map();

  // OTP request limits

  const limits = new Map();

  // Verified email tokens

  const proofs = new Map();

  // Secret key for protecting OTP values

  const key = crypto.randomBytes(32);

  const minute = 60 * 1000;

  // ========================================
  // PROTECT STORED OTP
  // ========================================

  const digest = (email, code) => {

    return crypto
      .createHmac('sha256', key)
      .update(email + '|' + code)
      .digest();

  };

  // ========================================
  // NORMALIZE EMAIL
  // ========================================

  const address = req => {

    return typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';

  };

  // ========================================
  // ERROR RESPONSE
  // ========================================

  const fail = (
    res,
    message,
    status = 400,
    code = ''
  ) => {

    return res.status(status).json({
      message,
      code
    });

  };

  const retry = (res, message) => {

    return fail(
      res,
      message,
      400,
      'NEW_OTP'
    );

  };

  // ========================================
  // REMOVE EXPIRED OTP AND TOKENS
  // ========================================

  setInterval(() => {

    for (const map of [pending, limits, proofs]) {

      for (const [id, value] of map) {

        if (value.until <= now()) {
          map.delete(id);
        }

      }

    }

  }, minute).unref();

  // ========================================
  // OTP REQUEST LIMIT
  // ========================================

  function limited(id, max, duration) {

    let bucket = limits.get(id);

    if (!bucket || bucket.until <= now()) {

      bucket = {
        count: 0,
        until: now() + duration
      };

      limits.set(id, bucket);

    }

    bucket.count += 1;

    return bucket.count > max;
  }

  // ========================================
  // SEND OTP
  // ========================================

  async function sendOtp(req, res) {

    const email = address(req);

    const emailPattern =
      /^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

    // Validate email

    if (
      !email ||
      email.length > 254 ||
      !emailPattern.test(email)
    ) {

      return fail(
        res,
        'Please enter a valid email address.'
      );

    }

    // Maximum 20 requests per IP in 15 minutes

    if (limited('ip:' + req.ip, 20, 15 * minute)) {

      return fail(
        res,
        'Too many requests. Please try again later.',
        429
      );

    }

    // 60-second resend cooldown

    if (limited('wait:' + email, 1, minute)) {

      return fail(
        res,
        'Please wait 60 seconds before resending OTP.',
        429
      );

    }

    // Maximum 5 OTP emails per hour

    if (limited('mail:' + email, 5, 60 * minute)) {

      return fail(
        res,
        'OTP limit reached. Please try again later.',
        429
      );

    }

    // Generate random 6-digit OTP

    const code = crypto
      .randomInt(100000, 1000000)
      .toString();

    // OTP expires in 5 minutes

    const record = {

      hash: digest(email, code),

      attempts: 5,

      until: now() + 5 * minute

    };

    pending.set(email, record);

    try {

      await send(email, code);

      return res.status(200).json({

        success: true,

        sent: true,

        message: 'OTP sent successfully.'

      });

    } catch (error) {

      if (pending.get(email) === record) {
        pending.delete(email);
      }

      console.error(
        'OTP email delivery failed:',
        error.code || 'MAIL_ERROR'
      );

      return retry(
        res,
        'Unable to send OTP. Please try again after one minute.'
      );

    }
  }

  // ========================================
  // VERIFY OTP
  // ========================================

  function verifyOtp(req, res) {

    const email = address(req);

    const record = pending.get(email);

    // Check whether OTP exists or has expired

    if (!record || record.until <= now()) {

      pending.delete(email);

      return retry(
        res,
        'OTP expired or unavailable. Request a new OTP.'
      );

    }

    const code = req.body?.code;

    // Compare entered OTP

    if (
      typeof code !== 'string' ||
      !/^\d{6}$/.test(code) ||
      !crypto.timingSafeEqual(
        record.hash,
        digest(email, code)
      )
    ) {

      record.attempts -= 1;

      if (record.attempts <= 0) {

        pending.delete(email);

        return retry(
          res,
          'Too many incorrect attempts. Request a new OTP.'
        );

      }

      return fail(
        res,
        'Wrong OTP. Please enter again.'
      );

    }

    // Remove OTP after successful verification

    pending.delete(email);

    // Generate verification token

    const emailProof = crypto
      .randomBytes(32)
      .toString('hex');

    proofs.set(emailProof, {

      email,

      until: now() + 15 * minute

    });

    res.set('Cache-Control', 'no-store');

    return res.status(200).json({

      success: true,

      message: 'Email verified successfully.',

      emailProof

    });

  }

  // ========================================
  // CHECK EMAIL BEFORE REGISTRATION
  // ========================================

  function requireVerified(req, res, next) {

    const token = req.body?.emailProof;

    const proof = proofs.get(token);

    if (
      !proof ||
      proof.until <= now() ||
      proof.email !== address(req)
    ) {

      return retry(
        res,
        'Please verify your email before submitting.'
      );

    }

    // Verification token can only be used once

    proofs.delete(token);

    // Remove temporary verification data

    delete req.body.emailProof;

    req.body.email = proof.email;

    // Continue to original registration route

    return next();

  }

  return {

    sendOtp,

    verifyOtp,

    requireVerified

  };

}

// ========================================
// OTP EMAIL TEMPLATE
// ========================================

const internOtp = registrationOtp((to, code) =>

  sendSystemEmail({

    to,

    subject: 'Saandrone | Email Verification OTP',

    text:
      `Your Saandrone registration OTP is ${code}. ` +
      'It expires in 5 minutes. Do not share it.',

    html: `

      <div style="
        background:#f2f5ff;
        padding:30px 15px;
        font-family:Arial,sans-serif;
      ">

        <div style="
          max-width:500px;
          margin:auto;
          background:#ffffff;
          border-radius:16px;
          overflow:hidden;
          border:1px solid #e2e8f0;
        ">

          <div style="
            background:#10182f;
            padding:25px;
            text-align:center;
          ">

            <h1 style="
              color:#ffffff;
              margin:0;
              font-size:26px;
            ">
              Saandrone
            </h1>

            <p style="
              color:#b8c6df;
              margin:8px 0 0;
              font-size:13px;
            ">
              Internship Application
            </p>

          </div>

          <div style="
            padding:30px;
            text-align:center;
          ">

            <h2 style="
              color:#17213d;
              margin-top:0;
            ">
              Verify your email
            </h2>

            <p style="
              color:#64748b;
              font-size:15px;
              line-height:1.6;
            ">
              Enter the following verification code
              to continue your internship application.
            </p>

            <div style="
              background:#eef2ff;
              border-radius:12px;
              padding:20px;
              margin:25px 0;
            ">

              <div style="
                color:#5346cf;
                font-size:34px;
                font-weight:bold;
                letter-spacing:7px;
              ">
                ${code}
              </div>

            </div>

            <p style="
              color:#334155;
              font-size:14px;
            ">
              This OTP is valid for
              <strong>5 minutes.</strong>
            </p>

            <p style="
              color:#64748b;
              font-size:13px;
              line-height:1.6;
            ">
              Do not share this OTP with anyone.
              If you did not request this code,
              please ignore this email.
            </p>

          </div>

          <div style="
            background:#f8fafc;
            padding:18px;
            text-align:center;
            font-size:12px;
            color:#64748b;
          ">
            Saandrone Internship Team
          </div>

        </div>

      </div>

    `

  })

);

// ========================================
// SEND OTP API
// ========================================

router.post(
  '/send-otp',
  internOtp.sendOtp
);

// ========================================
// VERIFY OTP API
// ========================================

router.post(
  '/verify-otp',
  internOtp.verifyOtp
);

// ========================================
// CHECK OTP BEFORE REGISTRATION
// ========================================

router.post(
  '/register',
  internOtp.requireVerified
);

// ========================================
// EXPORT ROUTER
// ========================================

export default router;