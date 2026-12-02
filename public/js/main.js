"use strict";

const eduLayoutReady =
  window.eduLayouts?.ready || Promise.resolve();

/* =========================================
   EduSaaS - Demo Account Verification
========================================= */

const eduVerification = {

  getAccount(email) {

    const key =
      "edusaas.account." + email.trim().toLowerCase();

    const savedAccount = localStorage.getItem(key);

    return savedAccount
      ? JSON.parse(savedAccount)
      : null;

  },

  saveAccount(email, role) {

    const normalizedEmail =
      email.trim().toLowerCase();

    const account = {
      email: normalizedEmail,
      role: role,
      emailVerified: false
    };

    localStorage.setItem(
      "edusaas.account." + normalizedEmail,
      JSON.stringify(account)
    );

    return account;

  },

  openVerification(email, source) {

    sessionStorage.setItem(
      "edusaas.verification",
      JSON.stringify({
        email: email.trim().toLowerCase(),
        source: source
      })
    );

    window.location.href = "EmailVerification.html";

  }

};

/* =========================================
   EduSaaS - Shared Page Features
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* Animated Statistics */

  function animateCounter(element) {
    if (element.dataset.animated === "true") return;

    const target = Number(element.dataset.count);
    const suffix = element.dataset.suffix || "";
    const prefix = element.dataset.prefix || "";

    if (!Number.isFinite(target)) return;

    element.dataset.animated = "true";

    const formatter = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    });

    if (reduceMotion) {
      element.textContent = prefix + formatter.format(target) + suffix;
      return;
    }

    const duration = 1600;
    const startTime = performance.now();

    function updateCounter(currentTime) {
      const progress = Math.min(
        (currentTime - startTime) / duration,
        1
      );

      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentValue = Math.floor(target * easedProgress);

      element.textContent =
        prefix + formatter.format(currentValue) + suffix;

      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      } else {
        element.textContent =
          prefix + formatter.format(target) + suffix;
      }
    }

    requestAnimationFrame(updateCounter);
  }

  const counterElements = document.querySelectorAll("[data-count]");

  if ("IntersectionObserver" in window && !reduceMotion) {
    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.35 }
    );

    counterElements.forEach((element) => {
      counterObserver.observe(element);
    });
  } else {
    counterElements.forEach(animateCounter);
  }

  /* Reveal Elements on Scroll */

  const revealElements = document.querySelectorAll(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((element) => {
      element.classList.add("is-visible");
    });
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );

    revealElements.forEach((element) => {
      revealObserver.observe(element);
    });
  }
});


/* =========================================
   Mobile Navigation Toggle
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  eduLayoutReady.then(() => {
    const menuToggle = document.querySelector(".menu-toggle");
    const navbarMenu = document.getElementById("navbarMenu");

    if (!menuToggle || !navbarMenu) return;

    if (menuToggle.dataset.layoutInitialized === "true") return;
    menuToggle.dataset.layoutInitialized = "true";

    function setMenu(isOpen) {
      navbarMenu.classList.toggle("open", isOpen);
      menuToggle.classList.toggle("active", isOpen);

      menuToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
      );

      menuToggle.setAttribute(
        "aria-label",
        isOpen
          ? "Close navigation menu"
          : "Open navigation menu"
      );
    }

    menuToggle.addEventListener("click", () => {
      const isOpen =
        menuToggle.getAttribute("aria-expanded") === "true";

      setMenu(!isOpen);
    });

    navbarMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        setMenu(false);
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setMenu(false);
      }
    });

    document.addEventListener("click", (event) => {
      if (
        !menuToggle.contains(event.target) &&
        !navbarMenu.contains(event.target)
      ) {
        setMenu(false);
      }
    });
  }).catch((error) => {
    console.error("Unable to initialize the landing navbar:", error);
  });
});


/* =========================================
   Sticky Navbar Scroll Effect
========================================= */

eduLayoutReady.then(() => {
  const navbar = document.querySelector(".navbar");

  if (!navbar) return;

  const updateNavbar = () => {
    navbar.classList.toggle("scrolled", window.scrollY > 20);
  };

  updateNavbar();

  window.addEventListener("scroll", updateNavbar, {
    passive: true,
  });
}).catch((error) => {
  console.error("Unable to initialize the landing navbar:", error);
});
/* =========================================
   EduSaaS — Multi-Step Signup & Email Confirmation
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const form = document.getElementById("signupForm");

  if (!form) return;

  const steps = [
    ...form.querySelectorAll("[data-signup-step]")
  ];

  const indicators = [
    ...form.querySelectorAll("[data-signup-indicator]")
  ];

  const nextButtons = [
    ...form.querySelectorAll("[data-signup-next]")
  ];

  const backButtons = [
    ...form.querySelectorAll("[data-signup-back]")
  ];

  const roleInputs = [
    ...form.querySelectorAll('input[name="role"]')
  ];

  const emailInput = document.getElementById("signupEmail");
  const passwordInput = document.getElementById("signupPassword");
  const passwordError = document.getElementById("passwordError");
  const signupMessage = document.getElementById("signupMessage");

  const confirmationScreen = document.getElementById(
    "emailConfirmationScreen"
  );

  const confirmationEmail = document.getElementById(
    "confirmationEmailAddress"
  );

  const confirmationFeedback = document.getElementById(
    "confirmationFeedback"
  );

  const resendButton = document.getElementById(
    "resendConfirmationBtn"
  );

  const backToSignupButton = document.getElementById(
    "backToSignupBtn"
  );

  const openEmailButton = document.getElementById(
    "openEmailAppBtn"
  );

  const authLayout = document.querySelector(".auth-layout");

  const authFormWrapper = document.querySelector(
    ".auth-form-wrapper"
  );

  const signupProgress = form.querySelector(".signup-progress");

  let currentStep = 0;
  let currentEmail = "";


  /* =========================================
     Account Role
  ========================================= */

  function selectedValue(inputs) {

    return inputs.find(
      (input) => input.checked
    )?.value || "";

  }


  /* =========================================
     Progress Visibility
  ========================================= */

  function updateProgressVisibility() {

    const isTeacher =
      selectedValue(roleInputs) === "teacher";

    if (signupProgress) {

      signupProgress.style.display =
        isTeacher ? "none" : "";

    }

    const signupSubtitle = document.getElementById(
      "signupSubtitle"
    );

    if (signupSubtitle) {

      signupSubtitle.style.display =
        isTeacher ? "" : "none";

    }

  }


  /* =========================================
     Enable Active Form Fields
  ========================================= */

  function setPanelEnabled(panel, enabled) {

    if (!panel) return;

    panel.querySelectorAll(
      "input, select, textarea"
    ).forEach((field) => {

      field.disabled = !enabled;

    });

  }


  /* =========================================
     Form Validation Styles
  ========================================= */

  function checkSignupFields() {

    const fields = form.querySelectorAll(
      'input[required]:not(:disabled), select[required]:not(:disabled), textarea[required]:not(:disabled)'
    );

    fields.forEach((field) => {

      const invalid = !field.checkValidity();

      field.classList.toggle(
        "is-invalid",
        invalid
      );

    });

  }

  form.addEventListener("click", (event) => {

    const button = event.target.closest("button");

    if (
      button &&
      button.textContent.trim().toLowerCase().includes("create")
    ) {

      checkSignupFields();

    }

  });

  form.addEventListener("input", (event) => {

    if (event.target.matches("input, select, textarea")) {

      event.target.classList.toggle(
        "is-invalid",
        !event.target.checkValidity()
      );

    }

  });

  form.addEventListener("change", (event) => {

    if (event.target.matches("input, select, textarea")) {

      event.target.classList.toggle(
        "is-invalid",
        !event.target.checkValidity()
      );

    }

  });


  /* =========================================
     Display Signup Step
  ========================================= */

  function showStep(index) {

    currentStep = Math.max(
      0,
      Math.min(index, steps.length - 1)
    );

    steps.forEach((step, i) => {

      const isActive = i === currentStep;

      step.hidden = !isActive;

      step.classList.toggle(
        "active",
        isActive
      );

      setPanelEnabled(step, isActive);

    });

    if (currentStep === 0) {

      setPanelEnabled(steps[0], true);

    }

    updateProgressVisibility();

    indicators.forEach((indicator, i) => {

      indicator.classList.toggle(
        "active",
        i === currentStep
      );

      indicator.classList.toggle(
        "completed",
        i < currentStep
      );

      if (i === currentStep) {

        indicator.setAttribute(
          "aria-current",
          "step"
        );

      } else {

        indicator.removeAttribute(
          "aria-current"
        );

      }

    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  }


  /* =========================================
     Validate Current Step
  ========================================= */

  function validateCurrentStep() {

    const activeStep = steps[currentStep];

    if (!activeStep) return false;

    /* STEP 1: ACCOUNT TYPE */

    if (currentStep === 0) {

      if (!selectedValue(roleInputs)) {

        form.reportValidity();

        return false;

      }

      return true;

    }

    /* STEP 2: PERSONAL INFORMATION */

    const requiredFields = [
      ...activeStep.querySelectorAll(
        "input[required], select[required]"
      )
    ];

    const firstInvalid = requiredFields.find(
      (field) =>
        !field.disabled &&
        !field.checkValidity()
    );

    if (firstInvalid) {

      firstInvalid.reportValidity();

      firstInvalid.focus();

      return false;

    }

    if (
      passwordInput &&
      passwordInput.value.length < 8
    ) {

      if (passwordError) {

        passwordError.hidden = false;

      }

      passwordInput.focus();

      return false;

    }

    if (passwordError) {

      passwordError.hidden = true;

    }

    return true;

  }


  /* =========================================
     Email Provider
  ========================================= */

  function updateEmailProviderLink() {

    if (!openEmailButton) return;

    const domain = currentEmail
      .split("@")[1]
      ?.toLowerCase();

    let url = "https://mail.google.com/";

    if (
      ["outlook.com", "hotmail.com", "live.com"]
        .includes(domain)
    ) {

      url = "https://outlook.live.com/mail/";

    } else if (
      ["yahoo.com", "yahoo.co.uk"]
        .includes(domain)
    ) {

      url = "https://mail.yahoo.com/";

    }

    openEmailButton.href = url;

  }


  /* =========================================
     Email Confirmation Screen
  ========================================= */

  function showConfirmationScreen(email) {

    currentEmail = email.trim();

    if (confirmationEmail) {

      confirmationEmail.textContent =
        currentEmail;

    }

    if (confirmationFeedback) {

      confirmationFeedback.textContent =
        "Demo mode: Email verification is not connected yet. No email has been sent.";

    }

    if (signupMessage) {

      signupMessage.textContent = "";

    }

    if (confirmationScreen) {

      confirmationScreen.hidden = false;

    }

    authLayout?.classList.add(
      "showing-confirmation"
    );

    if (authFormWrapper) {

      authFormWrapper.hidden = true;

    }

    form.hidden = true;

    updateEmailProviderLink();

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  }


  /* =========================================
     Back To Signup
  ========================================= */

  function returnToSignup() {

    if (confirmationScreen) {

      confirmationScreen.hidden = true;

    }

    authLayout?.classList.remove(
      "showing-confirmation"
    );

    if (authFormWrapper) {

      authFormWrapper.hidden = false;

    }

    form.hidden = false;

    if (confirmationFeedback) {

      confirmationFeedback.textContent = "";

    }

    showStep(1);

  }


  /* =========================================
     Preserve Personal Information By Role
  ========================================= */

  const personalFieldIds = [
    "signupFirstName",
    "signupLastName",
    "signupEmail",
    "signupnumber",
    "signupPassword"
  ];

  function getPersonalInfo() {

    const data = {};

    personalFieldIds.forEach((id) => {

      const field = document.getElementById(id);

      if (field) {

        data[id] = field.value;

      }

    });

    const terms = form.querySelector(
      ".terms-check input"
    );

    if (terms) {

      data.terms = terms.checked;

    }

    return data;

  }

  function setPersonalInfo(data) {

    personalFieldIds.forEach((id) => {

      const field = document.getElementById(id);

      if (field) {

        field.value = data[id] || "";

      }

    });

    const terms = form.querySelector(
      ".terms-check input"
    );

    if (terms) {

      terms.checked = data.terms || false;

    }

  }

  let currentPersonalRole =
    selectedValue(roleInputs);

  const personalInfoByRole = {

    student:
      currentPersonalRole === "student"
        ? getPersonalInfo()
        : null,

    teacher:
      currentPersonalRole === "teacher"
        ? getPersonalInfo()
        : null

  };

  roleInputs.forEach((input) => {

    input.addEventListener("change", () => {

      if (currentPersonalRole) {

        personalInfoByRole[currentPersonalRole] =
          getPersonalInfo();

      }

      const newRole = selectedValue(roleInputs);

      if (newRole) {

        setPersonalInfo(
          personalInfoByRole[newRole] || {}
        );

      }

      currentPersonalRole = newRole;

    });

  });


  /* =========================================
     Continue Button
  ========================================= */

  nextButtons.forEach((button) => {

    button.addEventListener("click", () => {

      if (
        currentStep === 0 &&
        validateCurrentStep()
      ) {

        showStep(1);

      }

    });

  });


  /* =========================================
     Back Button
  ========================================= */

  backButtons.forEach((button) => {

    button.addEventListener("click", () => {

      showStep(0);

    });

  });

  /* =========================================
     Create Account
  ========================================= */

  form.addEventListener("submit", (event) => {

    event.preventDefault();

    if (
      currentStep !== 1 ||
      !validateCurrentStep()
    ) {
      return;
    }

    const email =
      emailInput?.value.trim().toLowerCase() || "";

    if (!email) {
      emailInput?.focus();
      return;
    }

    const role = selectedValue(roleInputs);

    try {

      const existingAccount =
        eduVerification.getAccount(email);

      if (existingAccount) {

        if (signupMessage) {

          signupMessage.textContent =
            "An account with this email already exists. Please log in.";

          signupMessage.className =
            "auth-message is-visible is-error";

        }

        return;

      }

      eduVerification.saveAccount(email, role);

      eduVerification.openVerification(
        email,
        "signup"
      );

    } catch (error) {

      if (signupMessage) {

        signupMessage.textContent =
          "Unable to save your account. Please try again.";

        signupMessage.className =
          "auth-message is-visible is-error";

      }

    }

  });
  /* =========================================
     Password Validation
  ========================================= */

  passwordInput?.addEventListener("input", () => {

    if (
      passwordInput.value.length >= 8 &&
      passwordError
    ) {

      passwordError.hidden = true;

    }

  });


  /* =========================================
     Confirmation Back Button
  ========================================= */

  if (backToSignupButton) {

    backToSignupButton.addEventListener(
      "click",
      returnToSignup
    );

  }


  /* =========================================
     Resend Confirmation
  ========================================= */

  resendButton?.addEventListener("click", () => {

    if (confirmationFeedback) {

      confirmationFeedback.textContent =
        currentEmail
          ? "Resending isn't connected yet. No email has been sent."
          : "Please return to the signup form and enter your email.";

    }

  });


  /* =========================================
     Google Signup
  ========================================= */

  const googleSignupButton = document.getElementById(
    "googleSignupBtn"
  );

  const googleSignupMessage = document.getElementById(
    "googleSignupMessage"
  );

  googleSignupButton?.addEventListener("click", () => {

    if (googleSignupMessage) {

      googleSignupMessage.textContent =
        "Google Sign-In isn't connected yet.";

    }

  });


  /* =========================================
     Initial State
  ========================================= */

  showStep(0);

});
/* =========================================
   EduSaaS — Login
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const form = document.getElementById("loginForm");
  const email = document.getElementById("loginEmail");
  const password = document.getElementById("loginPassword");
  const message = document.getElementById("loginMessage");
  const googleButton = document.getElementById("googleLoginBtn");
  const googleMessage = document.getElementById("googleLoginMessage");
  const forgotLink = document.querySelector(".forgot-password-link");

  if (!form) return;

  function showMessage(text, type = "error") {
    if (!message) return;

    message.textContent = text;

    message.className =
      "auth-message is-visible " +
      (type === "success" ? "is-success" : "is-error");
  }

  function clearMessage() {
    if (!message) return;

    message.textContent = "";
    message.className = "auth-message";
  }

  /* LOGIN FORM */

  form.addEventListener("submit", (event) => {

    event.preventDefault();

    clearMessage();

    if (!email || !email.value.trim() || !email.validity.valid) {
      showMessage("Please enter a valid email address.");
      email?.focus();
      return;
    }

    if (!password || !password.value) {
      showMessage("Please enter your password.");
      password?.focus();
      return;
    }

    /* CHECK ACCOUNT VERIFICATION */

    const normalizedEmail =
      email.value.trim().toLowerCase();

    try {

      const account =
        eduVerification.getAccount(normalizedEmail);

      if (!account) {

        showMessage(
          "No account found. Please create an account first."
        );

        return;

      }

      if (account.emailVerified !== true) {

        eduVerification.openVerification(
          normalizedEmail,
          "login"
        );

        return;

      }

      if (account.role === "student") {

        window.location.href = "../student/StudentDashboard.html";

        return;

      }

      showMessage(
        "The teacher dashboard is not available yet."
      );

    } catch (error) {

      showMessage(
        "Unable to access your account. Please try again."
      );

    }
  });
  /* CLEAR VALIDATION MESSAGES */

  email?.addEventListener("input", clearMessage);
  password?.addEventListener("input", clearMessage);

  /* GOOGLE LOGIN */

  if (googleButton) {
    googleButton.addEventListener("click", () => {
      if (googleMessage) {
        googleMessage.textContent =
          "Google sign-in has not been connected yet.";
      }
    });
  }

  /* FORGOT PASSWORD */

  if (forgotLink) {
    forgotLink.addEventListener("click", (event) => {
      event.preventDefault();

      showMessage(
        "Password reset is not available yet."
      );
    });
  }

});


/* =========================================
   EduSaaS — Student Registration
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("studentRegistrationForm");

  if (!form) return;

  const steps = [
    ...form.querySelectorAll(".registration-form-step")
  ];

  const indicators = [
    ...document.querySelectorAll("[data-step-indicator]")
  ];

  const nextButtons = [
    ...form.querySelectorAll("[data-next-step]")
  ];

  const previousButtons = [
    ...form.querySelectorAll("[data-previous-step]")
  ];

  const subjectInputs = [
    ...form.querySelectorAll('input[name="subjects"]')
  ];

  const selectAllButton = document.getElementById("selectAllSubjects");

  const notificationButton = document.getElementById(
    "registrationNotificationBtn"
  );

  const profileButton = document.getElementById(
    "registrationProfileBtn"
  );

  let currentStep = 0;

  const registrationContainer = document.querySelector(
    ".registration-container"
  );

  const confirmationScreen = document.getElementById(
    "studentEmailConfirmationScreen"
  );

  const confirmationEmail = document.getElementById(
    "studentConfirmationEmail"
  );

  const confirmationFeedback = document.getElementById(
    "studentConfirmationFeedback"
  );

  const resendEmailButton = document.getElementById(
    "studentResendEmailBtn"
  );

  const openEmailButton = document.getElementById(
    "studentOpenEmailBtn"
  );

  let registeredEmail = "";

  /* Field validation helpers */

  function getErrorElement(fieldId) {
    return document.querySelector(
      `[data-error-for="${fieldId}"]`
    );
  }

  function showError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const errorElement = getErrorElement(fieldId);

    if (field) {
      field.setAttribute("aria-invalid", "true");
    }

    if (errorElement) {
      errorElement.textContent = message;
    }
  }

  function clearError(fieldId) {
    const field = document.getElementById(fieldId);
    const errorElement = getErrorElement(fieldId);

    if (field) {
      field.removeAttribute("aria-invalid");
    }

    if (errorElement) {
      errorElement.textContent = "";
    }
  }

  function clearStepErrors(stepElement) {
    stepElement.querySelectorAll("[data-error-for]").forEach((element) => {
      const fieldId = element.dataset.errorFor;
      clearError(fieldId);
    });
  }

  function validateRequiredField(fieldId, message) {
    const field = document.getElementById(fieldId);

    if (!field) return false;

    if (!field.value.trim()) {
      showError(fieldId, message);
      return false;
    }

    clearError(fieldId);
    return true;
  }

  function validateEmailField(fieldId, emptyMessage, invalidMessage) {
    const field = document.getElementById(fieldId);

    if (!field) return false;

    const email = field.value.trim();

    if (!email) {
      showError(fieldId, emptyMessage);
      return false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      showError(fieldId, invalidMessage);
      return false;
    }

    clearError(fieldId);
    return true;
  }

  function validateEmail() {
    return validateEmailField(
      "studentEmail",
      "Please enter your email address.",
      "Please enter a valid email address."
    );
  }

  function validateParentEmail() {
    return validateEmailField(
      "parentEmail",
      "Please enter parent's email address.",
      "Please enter a valid parent email address."
    );
  }

  function validatePhoneField(fieldId, emptyMessage, invalidMessage) {
    const field = document.getElementById(fieldId);

    if (!field) return false;

    const phone = field.value.trim();

    if (!phone) {
      showError(fieldId, emptyMessage);
      return false;
    }

    if (!/^[+]?[\d\s()-]{7,20}$/.test(phone)) {
      showError(fieldId, invalidMessage);
      return false;
    }

    clearError(fieldId);
    return true;
  }

  function validateStudentPhone() {
    return validatePhoneField(
      "studentPhone",
      "Student phone number is required.",
      "Please enter a valid student phone number."
    );
  }

  function validateParentPhone() {
    return validatePhoneField(
      "parentPhone",
      "Please enter parent's phone number.",
      "Please enter a valid parent phone number."
    );
  }

  function validatePasswords() {
    const password = document.getElementById("studentPassword");

    const confirmPassword = document.getElementById(
      "studentConfirmPassword"
    );

    if (!password || !confirmPassword) return false;

    let valid = true;

    if (password.value.length < 8) {
      showError(
        "studentPassword",
        "Your password must contain at least 8 characters."
      );
      valid = false;
    } else {
      clearError("studentPassword");
    }

    if (!confirmPassword.value) {
      showError(
        "studentConfirmPassword",
        "Please confirm your password."
      );
      valid = false;
    } else if (password.value !== confirmPassword.value) {
      showError(
        "studentConfirmPassword",
        "The passwords do not match."
      );
      valid = false;
    } else {
      clearError("studentConfirmPassword");
    }

    return valid;
  }

  function validateTerms() {
    const terms = document.getElementById("studentTerms");

    if (!terms) return false;

    if (!terms.checked) {
      showError("studentTerms", "Please accept the terms to continue.");
      return false;
    }

    clearError("studentTerms");
    return true;
  }

  function validateStep(stepIndex) {
    const step = steps[stepIndex];

    if (!step) return false;

    clearStepErrors(step);

    if (stepIndex === 0) {
      const firstNameValid = validateRequiredField(
        "studentFirstName",
        "Please enter your first name."
      );

      const lastNameValid = validateRequiredField(
        "studentLastName",
        "Please enter your last name."
      );

      const emailValid = validateEmail();
      const studentPhoneValid = validateStudentPhone();
      const parentPhoneValid = validateParentPhone();
      const parentEmailValid = validateParentEmail();
      const passwordsValid = validatePasswords();
      const termsValid = validateTerms();

      return (
        firstNameValid &&
        lastNameValid &&
        emailValid &&
        studentPhoneValid &&
        parentPhoneValid &&
        parentEmailValid &&
        passwordsValid &&
        termsValid
      );
    }

    if (stepIndex === 1) {
      const gradeValid = validateRequiredField(
        "studentGrade",
        "Please select your grade."
      );

      const selectedSubjects = subjectInputs.filter(
        (input) => input.checked
      );

      if (selectedSubjects.length === 0) {
        showError(
          "studentSubjects",
          "Please select at least one subject."
        );
      } else {
        clearError("studentSubjects");
      }

      return gradeValid && selectedSubjects.length > 0;
    }

    if (stepIndex === 2) {
      const schoolValid = validateRequiredField(
        "studentSchool",
        "Please enter your school name."
      );

      const schoolTypeValid = validateRequiredField(
        "studentSchoolType",
        "Please select your school type."
      );

      const countryValid = validateRequiredField(
        "studentCountry",
        "Please select your country."
      );

      const cityValid = validateRequiredField(
        "studentCity",
        "Please enter your city."
      );

      return (
        schoolValid &&
        schoolTypeValid &&
        countryValid &&
        cityValid
      );
    }

    return true;
  }

  /* Move between steps */

  function showStep(stepIndex) {
    if (steps.length === 0) return;

    currentStep = Math.max(
      0,
      Math.min(stepIndex, steps.length - 1)
    );

    steps.forEach((step, index) => {
      const isActive = index === currentStep;

      step.hidden = !isActive;
      step.classList.toggle("active", isActive);
    });

    indicators.forEach((indicator, index) => {
      indicator.classList.toggle("active", index === currentStep);
      indicator.classList.toggle("completed", index < currentStep);

      if (index === currentStep) {
        indicator.setAttribute("aria-current", "step");
      } else {
        indicator.removeAttribute("aria-current");
      }
    });

    updateSelectAllLabel();

    window.scrollTo({
      top: 0,
      behavior: window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
        ? "auto"
        : "smooth",
    });
  }

  nextButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (!validateStep(currentStep)) {
        const firstInvalid = steps[currentStep]?.querySelector(
          '[aria-invalid="true"]'
        );

        firstInvalid?.focus();
        return;
      }

      if (currentStep === 2) {
        updateReview();
      }

      showStep(currentStep + 1);
    });
  });

  previousButtons.forEach((button) => {
    button.addEventListener("click", () => {
      showStep(currentStep - 1);
    });
  });

  /* Subject selection */

  function updateSelectAllLabel() {
    if (!selectAllButton || subjectInputs.length === 0) return;

    const allSelected = subjectInputs.every(
      (input) => input.checked
    );

    selectAllButton.textContent = allSelected
      ? "Deselect All"
      : "Select All";
  }

  if (selectAllButton) {
    selectAllButton.addEventListener("click", () => {
      const allSelected = subjectInputs.every(
        (input) => input.checked
      );

      subjectInputs.forEach((input) => {
        input.checked = !allSelected;
      });

      if (subjectInputs.some((input) => input.checked)) {
        clearError("studentSubjects");
      }

      updateSelectAllLabel();
    });
  }

  subjectInputs.forEach((input) => {
    input.addEventListener("change", () => {
      if (subjectInputs.some((subject) => subject.checked)) {
        clearError("studentSubjects");
      }

      updateSelectAllLabel();
    });
  });

  /* Review information */

  function setReviewValue(elementId, value) {
    const element = document.getElementById(elementId);

    if (element) {
      element.textContent = value || "—";
    }
  }

  function updateReview() {
    const selectedSubjects = subjectInputs
      .filter((input) => input.checked)
      .map((input) => input.value);

    const firstName =
      document.getElementById("studentFirstName")?.value.trim() || "";

    const lastName =
      document.getElementById("studentLastName")?.value.trim() || "";

    const studentPhone =
      document.getElementById("studentPhone")?.value.trim() || "";

    const parentPhone =
      document.getElementById("parentPhone")?.value.trim() || "";

    const parentEmail =
      document.getElementById("parentEmail")?.value.trim() || "";

    const school =
      document.getElementById("studentSchool")?.value.trim() || "";

    const schoolType =
      document.getElementById("studentSchoolType")?.value || "";

    const country =
      document.getElementById("studentCountry")?.value || "";

    const city =
      document.getElementById("studentCity")?.value.trim() || "";

    setReviewValue("reviewFirstName", firstName);
    setReviewValue("reviewLastName", lastName);
    setReviewValue("reviewStudentPhone", studentPhone);
    setReviewValue("reviewParentPhone", parentPhone);
    setReviewValue("reviewParentEmail", parentEmail);

    setReviewValue(
      "reviewEmail",
      document.getElementById("studentEmail")?.value.trim() || ""
    );

    setReviewValue(
      "reviewGrade",
      document.getElementById("studentGrade")?.value || ""
    );

    setReviewValue("reviewSubjects", selectedSubjects.join(", "));
    setReviewValue("reviewSchool", school);
    setReviewValue("reviewSchoolType", schoolType);

    setReviewValue(
      "reviewLocation",
      [country, city].filter(Boolean).join(" / ")
    );
  }
  /* Final Form Submission */
  form.addEventListener("submit", (event) => {

    event.preventDefault();

    if (
      currentStep !== 3 ||
      !validateStep(0) ||
      !validateStep(1) ||
      !validateStep(2)
    ) {
      return;
    }

    updateReview();

    registeredEmail =
      document.getElementById("studentEmail")?.value.trim() || "";

    if (
      !registrationContainer ||
      !confirmationScreen ||
      !confirmationEmail
    ) {
      return;
    }

    confirmationEmail.textContent = registeredEmail;

    if (confirmationFeedback) {
      confirmationFeedback.textContent =
        "Demo mode: No verification email has been sent.";
    }

    const emailDomain = registeredEmail
      .split("@")[1]
      ?.toLowerCase();

    let emailUrl = "https://mail.google.com/";

    if (
      emailDomain === "outlook.com" ||
      emailDomain === "hotmail.com" ||
      emailDomain === "live.com"
    ) {
      emailUrl = "https://outlook.live.com/mail/";
    } else if (emailDomain === "yahoo.com") {
      emailUrl = "https://mail.yahoo.com/";
    }

    if (openEmailButton) {
      openEmailButton.href = emailUrl;
    }

    registrationContainer.hidden = true;
    confirmationScreen.hidden = false;

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  });

  /* Resend confirmation (demo only) */

  if (resendEmailButton) {
    resendEmailButton.addEventListener("click", () => {
      if (confirmationFeedback) {
        confirmationFeedback.textContent =
          "Resending is not connected yet. No email has been sent.";
      }
    });
  }

  /* Clear field errors while correcting input */

  [
    "studentFirstName",
    "studentLastName",
    "studentEmail",
    "studentPhone",
    "parentPhone",
    "parentEmail",
    "studentPassword",
    "studentConfirmPassword",
    "studentGrade",
    "studentSchool",
    "studentSchoolType",
    "studentCountry",
    "studentCity",
  ].forEach((fieldId) => {
    const field = document.getElementById(fieldId);

    if (!field) return;

    const eventName =
      field.tagName === "SELECT" ? "change" : "input";

    field.addEventListener(eventName, () => {
      if (field.value.trim()) {
        clearError(fieldId);
      }

      if (fieldId === "studentEmail") {
        validateEmail();
      }

      if (fieldId === "parentEmail") {
        validateParentEmail();
      }

      if (fieldId === "studentPhone") {
        validateStudentPhone();
      }

      if (fieldId === "parentPhone") {
        validateParentPhone();
      }

      if (
        fieldId === "studentPassword" ||
        fieldId === "studentConfirmPassword"
      ) {
        const password = document.getElementById("studentPassword");

        const confirmPassword = document.getElementById(
          "studentConfirmPassword"
        );

        if (
          password &&
          confirmPassword &&
          password.value &&
          confirmPassword.value &&
          password.value === confirmPassword.value
        ) {
          clearError("studentPassword");
          clearError("studentConfirmPassword");
        }
      }
    });
  });

  document.getElementById("studentTerms")?.addEventListener(
    "change",
    () => {
      if (document.getElementById("studentTerms")?.checked) {
        clearError("studentTerms");
      }
    }
  );

  /* Navbar buttons */

  if (notificationButton) {
    notificationButton.addEventListener("click", () => {
      notificationButton.setAttribute(
        "aria-label",
        "Notifications: no new notifications"
      );

      const dot = notificationButton.querySelector(
        ".registration-notification-dot"
      );

      if (dot) {
        dot.hidden = true;
      }
    });
  }

  if (profileButton) {
    profileButton.addEventListener("click", () => {
      const existingMessage = document.getElementById(
        "registrationProfileMessage"
      );

      if (existingMessage) {
        existingMessage.remove();
        profileButton.setAttribute("aria-expanded", "false");
        return;
      }

      const message = document.createElement("div");

      message.id = "registrationProfileMessage";
      message.className = "registration-profile-message";

      message.textContent =
        "Your profile will be available after sign in.";

      message.setAttribute("role", "status");

      profileButton.insertAdjacentElement("afterend", message);
      profileButton.setAttribute("aria-expanded", "true");
    });
  }

  /* Initial state */

  showStep(0);
});

/* =========================================
   Password Visibility Toggle
========================================= */

document.querySelectorAll("[data-password-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const inputId = button.dataset.passwordToggle;
    const passwordInput = document.getElementById(inputId);

    if (!passwordInput) return;

    const showPassword = passwordInput.type === "password";

    passwordInput.type = showPassword ? "text" : "password";

    button.textContent = showPassword ? "Hide" : "Show";

    button.setAttribute("aria-pressed", String(showPassword));

    button.setAttribute(
      "aria-label",
      showPassword ? "Hide password" : "Show password"
    );
  });
});


/* ==========================================
   EDUSAAS STUDENT DASHBOARD
   Frontend Demo
========================================== */

document.addEventListener("DOMContentLoaded", () => {
  eduLayoutReady.then(() => {
    // Run only on student dashboard pages

    if (!document.body.classList.contains("student-dashboard")) {
      return;
    }

    if (document.body.dataset.layoutInitialized === "true") return;
    document.body.dataset.layoutInitialized = "true";

    /* DATA */

    const data = {
      courses: [
        {
          id: "neural-networks",
          title: "Neural Networks",
          category: "Artificial Intelligence",
          description:
            "Explore neural networks, deep learning and intelligent models.",
          image:
            "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=80",
          progress: 68,
          lessons: "8 of 12 lessons"
        },
        {
          id: "operating-systems",
          title: "Operating Systems",
          category: "Computer Science",
          description:
            "Understand processes, memory management and modern operating systems.",
          image:
            "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80",
          progress: 42,
          lessons: "5 of 12 lessons"
        },
        {
          id: "data-structures",
          title: "Data Structures",
          category: "Programming",
          description:
            "Master arrays, linked lists, stacks, queues, trees and graphs.",
          image:
            "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80",

          progress: 85,
          lessons: "11 of 13 lessons"
        },

        {
          id: "database-systems",
          title: "Database Systems",
          category: "Computer Science",
          description:
            "Learn database design, SQL queries and relational database management.",
          image:
            "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&auto=format&fit=crop&q=80",
          progress: 60,
          lessons: "6 of 10 lessons"
        },

        {
          id: "web-development",
          title: "Web Development",
          category: "Programming",
          description:
            "Build modern responsive websites using HTML, CSS and JavaScript.",
          image:
            "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=80",
          progress: 25,
          lessons: "4 of 16 lessons"
        },

        {
          id: "computer-networks",
          title: "Computer Networks",
          category: "Computer Science",
          description:
            "Understand network architecture, communication protocols and connectivity.",
          image:
            "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&auto=format&fit=crop&q=80",
          progress: 100,
          lessons: "12 of 12 lessons"
        },

        {
          id: "software-engineering",
          title: "Software Engineering",
          category: "Computer Science",
          description:
            "Explore software design, development methodologies and testing techniques.",
          image:
            "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
          progress: 50,
          lessons: "7 of 14 lessons"
        },

        {
          id: "cybersecurity",
          title: "Cybersecurity Fundamentals",
          category: "Computer Science",
          description:
            "Discover security principles, common threats and data protection techniques.",
          image:
            "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80",
          progress: 0,
          lessons: "0 of 10 lessons"
        },

        {
          id: "cloud-computing",
          title: "Cloud Computing",
          category: "Computer Science",
          description:
            "Learn cloud infrastructure, virtualization and modern cloud services.",
          image:
            "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80",
          progress: 100,
          lessons: "15 of 15 lessons"
        }

      ],

      plan: [

        {
          title: "Watch Lesson 9",
          subtitle: "Neural Networks",
          time: "30 min",
          icon: "play-circle",
          tone: "sd-blue"
        },
        {
          title: "Take Quick Quiz",
          subtitle: "Operating Systems",
          time: "15 min",
          icon: "clipboard-check",
          tone: "sd-rose"
        },
        {
          title: "Review Summary",
          subtitle: "Data Structures",
          time: "10 min",
          icon: "book-open-check",
          tone: "sd-mint"
        }
      ],

      assessments: [
        {
          title: "Neural Networks Quiz",
          course: "Neural Networks",
          detail: "Score: 92%",
          status: "Completed"
        },
        {
          title: "OS Fundamentals Quiz",
          course: "Operating Systems",
          detail: "Not started",
          status: "Upcoming"
        },
        {
          title: "Data Structures Test",
          course: "Data Structures",
          detail: "Score: 88%",
          status: "Completed"
        }
      ],

      notifications: [
        {
          title: "New lesson available",
          detail: "A new Neural Networks lesson is ready.",
          time: "Today",
          icon: "book-open",
          read: false
        },
        {
          title: "Assessment reminder",
          detail: "Your Operating Systems quiz is coming up.",
          time: "Yesterday",
          icon: "clipboard-check",
          read: false
        },
        {
          title: "Great progress!",
          detail: "You reached 85% in Data Structures.",
          time: "2 days ago",
          icon: "award",
          read: true
        }
      ]
    };

    /* HELPERS */

    const $ = selector => document.querySelector(selector);

    function make(tag, className = "", text = "") {
      const element = document.createElement(tag);

      element.className = className;
      element.textContent = text;

      return element;
    }

    function makeIcon(name) {
      const element = document.createElement("i");

      element.setAttribute("data-lucide", name);

      return element;
    }

    function refreshIcons() {
      if (window.lucide?.createIcons) {
        window.lucide.createIcons();
      }
    }

    function setText(selector, value) {
      const element = $(selector);

      if (element) {
        element.textContent = value;
      }
    }

    function makeImage(course) {
      const image = document.createElement("img");

      image.src = course.image;
      image.alt = course.title;
      image.loading = "lazy";

      return image;
    }

    function progressMeta(label, value) {
      const wrapper = make("div", "sd-progress-meta");

      wrapper.append(
        make("span", "", label),
        make("strong", "", `${value}%`)
      );

      return wrapper;
    }

    function progressBar(value) {
      const track = make("div", "sd-progress-track");
      const fill = make("span", "sd-progress-fill");

      fill.style.width = `${value}%`;

      track.append(fill);

      return track;
    }

    /* LOAD NEWLY ENROLLED PUBLIC COURSES */

    try {

      const enrolledPublicCourses = JSON.parse(

        localStorage.getItem(
          "edusaas.student-enrolled-courses.v1"
        ) || "[]"

      );

      if (Array.isArray(enrolledPublicCourses)) {

        enrolledPublicCourses.forEach(course => {

          const alreadyExists = data.courses.some(
            item => item.id === course.id
          );

          if (!alreadyExists) {

            data.courses.push(course);

          }

        });

      }

    } catch (error) {

      console.error(
        "Unable to load enrolled public courses:",
        error
      );

    }

    /* SHARE ENROLLED COURSES */

    window.eduStudentCourses = data.courses;

    sessionStorage.setItem(
      "edusaas.course-details.courses",
      JSON.stringify(data.courses)
    );

    document.dispatchEvent(
      new CustomEvent("edu-student-courses-ready")
    );

    /* MY COURSES PAGINATION */

    const scPageSize = 6;

    let scVisibleCount = scPageSize;

    const homePageSize = 6;

    let homeExpanded = false;

    $("#homeLoadMore")?.addEventListener("click", () => {

      homeExpanded = !homeExpanded;

      renderCourses(
        $("#sdSearchInput")?.value || ""
      );

    });

    /* ENROLLED COURSES */

    function renderCourses(search = "") {

      const grid = $("#sdCourseGrid");

      if (!grid) return;

      grid.replaceChildren();

      const statusFilter =
        $("#scStatusFilter")?.value || "all";

      const filteredCourses = data.courses.filter(course => {

        const matchesSearch =
          `${course.title} ${course.category}`
            .toLowerCase()
            .includes(search.toLowerCase().trim());

        const progress = Number(course.progress || 0);

        const status =
          progress >= 100
            ? "completed"
            : progress > 0
              ? "in-progress"
              : "not-started";

        const matchesStatus =
          statusFilter === "all" ||
          statusFilter === status;

        return matchesSearch && matchesStatus;

      });

      const empty = $("#sdSearchEmpty");

      if (empty) {
        empty.hidden = filteredCourses.length > 0;
      }

      const isMyCoursesPage =
        document.body.classList.contains(
          "student-courses-page"
        );

      const isHomePage = Boolean(
        document.getElementById("homeLoadMore")
      );

      const visibleCourses = isMyCoursesPage

        ? filteredCourses.slice(0, scVisibleCount)

        : isHomePage && !homeExpanded

          ? filteredCourses.slice(0, homePageSize)

          : filteredCourses;


      /* HOME SHOW MORE / SHOW LESS */

      const homeWrapper =
        document.getElementById("homeLoadMoreWrapper");

      const homeButton =
        document.getElementById("homeLoadMore");

      const homeCount =
        document.getElementById("homeShowingCount");

      if (homeWrapper && homeButton && homeCount) {

        homeWrapper.hidden =
          filteredCourses.length <= homePageSize;

        homeButton.innerHTML = homeExpanded

          ? `Show Less <i data-lucide="chevron-up"></i>`

          : `Show More <i data-lucide="chevron-down"></i>`;

        homeButton.setAttribute(
          "aria-expanded",
          String(homeExpanded)
        );

        homeCount.textContent =
          `Showing ${visibleCourses.length} of ${filteredCourses.length} courses`;

      }

      visibleCourses.forEach(course => {

        const card = make("article", "sd-course-card");

        const art = make("div", "sd-course-art");

        art.append(makeImage(course));

        const body = make("div", "sd-course-body");

        const progress = make("div", "sd-course-progress");

        progress.append(
          progressMeta("Course Progress", course.progress),
          progressBar(course.progress)
        );

        const footer = make("div", "sd-course-footer");

        const lessons = make(
          "span",
          "sd-course-lessons",
          course.lessons
        );

        const button = make(
          "a",
          "sd-course-continue-btn",
          course.progress >= 100
            ? "Review Course"
            : course.progress > 0
              ? "Continue Learning"
              : "Start Learning"
        );

        button.href =
          "CourseDetails.html?courseId=" +
          encodeURIComponent(course.id);

        button.append(makeIcon("arrow-right"));

        footer.append(lessons, button);

        body.append(
          make("span", "sd-course-category", course.category),
          make("h3", "", course.title),
          make("p", "", course.description),
          progress,
          footer
        );

        card.append(art, body);

        grid.append(card);

      });

      setText(
        "#sdCourseCount",
        `${filteredCourses.length} courses`
      );

      setText(
        "#scEnrolledCount",
        data.courses.length
      );

      setText(
        "#scInProgressCount",
        data.courses.filter(course =>
          course.progress > 0 &&
          course.progress < 100
        ).length
      );

      setText(
        "#scCompletedCount",
        data.courses.filter(course =>
          course.progress >= 100
        ).length
      );

      /* UPDATE LOAD MORE */

      const scLoadMoreWrapper =
        document.getElementById("scLoadMoreWrapper");

      const scLoadMoreButton =
        document.getElementById("scLoadMore");

      const scShowingCount =
        document.getElementById("scShowingCount");

      if (scLoadMoreWrapper) {

        scLoadMoreWrapper.hidden =
          filteredCourses.length === 0;

        scLoadMoreButton.hidden =
          filteredCourses.length <= scPageSize;

        const scAllVisible =
          visibleCourses.length >= filteredCourses.length;

        scLoadMoreButton.dataset.expanded =
          String(scAllVisible);

        scLoadMoreButton.innerHTML = scAllVisible
          ? `Show Less <i data-lucide="chevron-up"></i>`
          : `Show More <i data-lucide="chevron-down"></i>`;

        scShowingCount.textContent =
          `Showing ${visibleCourses.length} of ${filteredCourses.length} courses`;

      }

      refreshIcons();

    }

    /* CONTINUE LEARNING */

    function renderFeatured() {

      const container = $("#sdContinueCourse");

      if (!container) return;

      container.replaceChildren();

      const course = data.courses[0];

      if (!course) {
        container.textContent = "No enrolled courses yet.";
        return;
      }

      const wrapper = make("div", "sd-featured-course");

      const art = make("div", "sd-featured-art");

      art.append(makeImage(course));

      const details = make("div", "sd-featured-details");

      const button = make(
        "a",
        "sd-course-continue-btn",
        course.progress >= 100
          ? "Review Course"
          : course.progress > 0
            ? "Continue Learning"
            : "Start Learning"
      );

      const courseStatus = make(
        "span",
        "sc-course-status",
        course.progress >= 100
          ? "Completed"
          : course.progress > 0
            ? "In Progress"
            : "Not Started"
      );

      courseStatus.dataset.status =
        course.progress >= 100
          ? "completed"
          : course.progress > 0
            ? "in-progress"
            : "not-started";

      if (
        document.body.classList.contains(
          "student-courses-page"
        )
      ) {
        art.append(courseStatus);
      }

      button.href = "#";

      button.href =
        "CourseDetails.html?courseId=" +
        encodeURIComponent(course.id);

      button.append(makeIcon("arrow-right"));

      details.append(
        make("span", "sd-course-category", course.category),
        make("h3", "", course.title),
        make("p", "", course.lessons),
        progressMeta("Progress", course.progress),
        progressBar(course.progress),
        button
      );

      wrapper.append(art, details);

      container.append(wrapper);
    }

    /* TODAY'S PLAN */

    function renderPlan() {

      const container = $("#sdTodayPlan");

      if (!container) return;

      container.replaceChildren();

      data.plan.forEach(item => {

        const row = make("div", "sd-plan-item");

        const symbol = make(
          "span",
          `sd-mini-icon ${item.tone}`
        );

        symbol.append(makeIcon(item.icon));

        const copy = make("div", "sd-plan-copy");

        copy.append(
          make("strong", "", item.title),
          make("small", "", item.subtitle)
        );

        row.append(
          symbol,
          copy,
          make("span", "sd-plan-time", item.time)
        );

        container.append(row);

      });
    }

    /* PROGRESS */

    function renderProgress() {

      const courses = data.courses;

      const average = courses.length
        ? Math.round(
          courses.reduce(
            (sum, course) => sum + course.progress,
            0
          ) / courses.length
        )
        : 0;

      setText("#sdStatCourses", courses.length);

      setText("#sdStatProgress", `${average}%`);

      setText("#sdProgressRingText", `${average}%`);

      const ring = $("#sdProgressRing");

      if (ring) {

        ring.style.background =
          `conic-gradient(
          var(--color-mint) ${average}%,
          var(--color-background) ${average}%
        )`;

      }

      const container = $("#sdProgressBars");

      if (!container) return;

      container.replaceChildren();

      courses.forEach(course => {

        const item = make("div", "sd-progress-item");

        item.append(
          progressMeta(course.title, course.progress),
          progressBar(course.progress)
        );

        container.append(item);

      });
    }

    /* ASSESSMENTS */

    function renderAssessments() {

      const completed = data.assessments.filter(
        assessment => assessment.status === "Completed"
      ).length;

      setText("#sdStatAssessments", completed);

      const container = $("#sdAssessmentList");

      if (!container) return;

      container.replaceChildren();

      data.assessments.forEach(assessment => {

        const row = make("div", "sd-list-item");

        const symbol = make(
          "span",
          "sd-mini-icon sd-blue"
        );

        symbol.append(makeIcon("clipboard-check"));

        const copy = make("div", "sd-list-copy");

        copy.append(
          make("strong", "", assessment.title),
          make(
            "small",
            "",
            `${assessment.course} · ${assessment.detail}`
          )
        );

        const status = make(
          "span",
          "sd-status-pill" +
          (assessment.status === "Upcoming"
            ? " upcoming"
            : ""),
          assessment.status
        );

        row.append(symbol, copy, status);

        container.append(row);

      });
    }

    /* NOTIFICATIONS */

    function createNotification(notification) {

      const row = make(
        "div",
        "sd-list-item" +
        (!notification.read ? " unread" : "")
      );

      const symbol = make(
        "span",
        "sd-mini-icon sd-rose"
      );

      symbol.append(makeIcon(notification.icon));

      const copy = make("div", "sd-list-copy");

      copy.append(
        make("strong", "", notification.title),
        make("small", "", notification.detail),
        make(
          "span",
          "sd-notification-time",
          notification.time
        )
      );

      row.append(symbol, copy);

      if (!notification.read) {
        row.append(make("span", "sd-unread-mark"));
      }

      return row;
    }

    function renderNotifications() {

      const overview = $("#sdNotificationList");

      const dropdown = $("#sdDropdownNotificationList");

      // Home Overview

      if (overview) {

        overview.replaceChildren();

        data.notifications.slice(0, 3)
          .forEach(notification => {

            overview.append(
              createNotification(notification)
            );

          });
      }

      // Header Dropdown

      if (dropdown) {

        dropdown.replaceChildren();

        data.notifications.forEach(notification => {

          dropdown.append(
            createNotification(notification)
          );

        });
      }

      // Unread Counter

      const unread = data.notifications.filter(
        notification => !notification.read
      ).length;

      setText("#sdStatUnread", unread);

      setText("#sdNavUnread", unread);

      const navUnread = $("#sdNavUnread");

      const topDot = $("#sdTopDot");

      if (navUnread) {
        navUnread.hidden = unread === 0;
      }

      if (topDot) {
        topDot.hidden = unread === 0;
      }

      setText(
        "#sdDropdownUnread",
        unread === 0
          ? "You're all caught up!"
          : `${unread} unread notification${unread === 1 ? "" : "s"}`
      );

      refreshIcons();
    }

    /* MOBILE SIDEBAR */

    const sidebar = $("#sdSidebar");

    const backdrop = $("#sdBackdrop");

    const menuBtn = $("#sdMenuBtn");

    function setSidebar(open) {

      sidebar?.classList.toggle("open", open);

      if (
        document.body.classList.contains("rag-history-page")
      ) {

        $("#ragHistorySidebar")?.classList.toggle(
          "open",
          open &&
          document.body.classList.contains("rag-chat-open")
        );

      }

      backdrop?.classList.toggle("open", open);

      if (backdrop) {
        backdrop.hidden = !open;
      }

      menuBtn?.setAttribute(
        "aria-expanded",
        String(open)
      );
    }

    menuBtn?.addEventListener("click", () => {

      const isOpen = sidebar?.classList.contains("open");

      setSidebar(!isOpen);

    });

    backdrop?.addEventListener("click", () => {

      setSidebar(false);

    });

    /* NOTIFICATION DROPDOWN */

    const notificationDropdown =
      $("#sdNotificationDropdown");

    const notificationBtn =
      $("#sdNotificationBtn");

    const sidebarNotificationBtn =
      $("#sdSidebarNotificationBtn");

    const viewNotificationsBtn =
      $("#sdViewNotifications");

    function setNotifications(open) {

      if (!notificationDropdown) return;

      notificationDropdown.hidden = !open;

      notificationBtn?.setAttribute(
        "aria-expanded",
        String(open)
      );

      sidebarNotificationBtn?.setAttribute(
        "aria-expanded",
        String(open)
      );
    }

    function toggleNotifications() {

      if (!notificationDropdown) return;

      const shouldOpen = notificationDropdown.hidden;

      if (shouldOpen) {
        setSidebar(false);
      }

      setNotifications(shouldOpen);
    }

    // Header Bell

    if (
      notificationBtn &&
      notificationBtn.dataset.notificationInitialized !== "true"
    ) {
      notificationBtn.dataset.notificationInitialized = "true";
      notificationBtn.addEventListener(
        "click",
        toggleNotifications
      );
    }

    // Sidebar Notifications

    if (
      sidebarNotificationBtn &&
      sidebarNotificationBtn.dataset.notificationInitialized !== "true"
    ) {
      sidebarNotificationBtn.dataset.notificationInitialized = "true";
      sidebarNotificationBtn.addEventListener(
        "click",
        toggleNotifications
      );
    }

    // Home Overview - View All

    viewNotificationsBtn?.addEventListener(
      "click",
      () => {

        setSidebar(false);

        window.scrollTo({
          top: 0,
          behavior: "smooth"
        });

        setNotifications(true);

      }
    );

    // Close Button

    const closeNotificationsButton =
      $("#sdCloseNotifications");

    if (
      closeNotificationsButton &&
      closeNotificationsButton.dataset.notificationInitialized !== "true"
    ) {
      closeNotificationsButton.dataset.notificationInitialized = "true";
      closeNotificationsButton.addEventListener(
        "click",
        () => {

          setNotifications(false);

          notificationBtn?.focus();

        }
      );
    }

    // Close when clicking outside

    if (
      notificationDropdown &&
      notificationDropdown.dataset.outsideDismissInitialized !== "true"
    ) {
      notificationDropdown.dataset.outsideDismissInitialized = "true";

      document.addEventListener("click", event => {

        if (notificationDropdown.hidden) return;

        const clickedInside =
          notificationDropdown.contains(event.target);

        const clickedBell =
          notificationBtn?.contains(event.target);

        const clickedSidebar =
          sidebarNotificationBtn?.contains(event.target);

        const clickedViewAll =
          viewNotificationsBtn?.contains(event.target);

        if (
          !clickedInside &&
          !clickedBell &&
          !clickedSidebar &&
          !clickedViewAll
        ) {

          setNotifications(false);

        }
      });
    }

    // Escape Key

    if (
      notificationDropdown &&
      notificationDropdown.dataset.escapeDismissInitialized !== "true"
    ) {
      notificationDropdown.dataset.escapeDismissInitialized = "true";

      document.addEventListener("keydown", event => {

        if (event.key !== "Escape") return;

        if (!notificationDropdown.hidden) {

          setNotifications(false);

          notificationBtn?.focus();

        }

        setSidebar(false);

      });
    }

    /* MARK ALL AS READ */

    const markReadButton = $("#sdDropdownMarkRead");

    if (
      markReadButton &&
      markReadButton.dataset.notificationInitialized !== "true"
    ) {
      markReadButton.dataset.notificationInitialized = "true";
      markReadButton.addEventListener(
        "click",
        () => {

          data.notifications.forEach(notification => {
            notification.read = true;
          });

          renderNotifications();

        }
      );
    }

    /* SEARCH */

    $("#sdSearchInput")?.addEventListener(
      "input",
      event => {

        renderCourses(event.target.value);

      }
    );

    /* MY COURSES SEARCH AND FILTERS */

    function updateMyCourses() {

      scVisibleCount = scPageSize;

      renderCourses(
        $("#scSearch")?.value || ""
      );

    }

    $("#scLoadMore")?.addEventListener(
      "click",
      () => {

        const button = $("#scLoadMore");

        const isExpanded =
          button.dataset.expanded === "true";

        scVisibleCount = isExpanded
          ? scPageSize
          : scVisibleCount + scPageSize;

        renderCourses(
          $("#scSearch")?.value || ""
        );

      }
    );

    /* ==========================================
       ACTIVE SIDEBAR PAGE
    ========================================== */

    function updateActiveSidebar() {

      const currentPage = decodeURIComponent(
        window.location.pathname
      ).split("/").pop().toLowerCase();

      const currentHash = window.location.hash;

      const links = Array.from(
        document.querySelectorAll(
          ".sd-side-nav .sd-side-link"
        )
      );

      let activeLink = null;

      // Find the current page
      links.forEach(link => {

        if (link.tagName !== "A") return;

        const url = new URL(link.href);

        const linkPage = decodeURIComponent(
          url.pathname
        ).split("/").pop().toLowerCase();

        if (linkPage !== currentPage) return;

        if (currentPage === "studentdashboard.html") {

          const targetHash =
            currentHash === "#progress"
              ? "#progress"
              : "#home";

          if (url.hash === targetHash) {
            activeLink = link;
          }

        } else if (!url.hash || url.hash === currentHash) {

          activeLink = link;

        }

      });

      // Keep the HTML active state if no URL matches
      if (!activeLink) {
        activeLink = links.find(link =>
          link.tagName === "A" &&
          link.classList.contains("active")
        );
      }

      // Only one active link
      links.forEach(link => {

        const isActive = link === activeLink;

        link.classList.toggle("active", isActive);

        if (isActive) {
          link.setAttribute("aria-current", "page");
        } else {
          link.removeAttribute("aria-current");
        }

      });

    }

    updateActiveSidebar();

    window.addEventListener(
      "hashchange",
      updateActiveSidebar
    );

    window.addEventListener(
      "pageshow",
      updateActiveSidebar
    );


    /* SIDEBAR NAVIGATION */

    document.querySelectorAll(
      ".sd-side-nav a.sd-side-link"
    ).forEach(link => {

      link.addEventListener("click", () => {

        setSidebar(false);

        setNotifications(false);

      });

    });


    /* STUDENT PROFILE */

    const studentName = "Student";

    const initials = studentName === "Student"
      ? "ST"
      : studentName
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("");

    document.querySelectorAll(
      "[data-sd-name]"
    ).forEach(element => {

      element.textContent = studentName;

    });

    document.querySelectorAll(
      "[data-sd-avatar]"
    ).forEach(element => {

      element.textContent = initials;

    });

    setText(
      "#sdFirstName",
      studentName.split(/\s+/)[0]
    );

    /* CURRENT DATE */

    setText(
      "#sdTodayDate",
      new Intl.DateTimeFormat("en", {
        weekday: "short",
        month: "short",
        day: "numeric"
      }).format(new Date())
    );

    /* LOG OUT */

    $("#sdLogoutBtn")?.addEventListener(
      "click",
      () => {

        const confirmed = window.confirm(
          "Are you sure you want to log out?"
        );

        if (!confirmed) return;

        window.alert(
          "Demo mode: connect Log Out to your authentication system."
        );

      }
    );



    /* ==========================================
       EDUSAAS - RAG AI ASSISTANT
       SINGLE PAGE
    ========================================== */

    function initRagAssistant() {

      /* PAGE ELEMENTS */

      const coursesView = $("#ragCoursesView");

      const chatView = $("#ragChatView");

      const grid = $("#ragCourseGrid");

      if (!coursesView || !chatView || !grid) return;


      /* CHAT ELEMENTS */

      const searchInput = $("#ragSearchInput");

      const searchWrapper = $("#ragSearchWrapper");

      const topbarTitle = $("#ragTopbarTitle");

      const sidebarLink = $("#ragSidebarLink");

      const backBtn = $("#ragBackBtn");

      const newChatBtn = $("#ragNewChatBtn");

      const courseTitle = $("#ragChatCourseTitle");

      const courseId = $("#ragChatCourseId");

      const form = $("#ragChatForm");

      const messages = $("#ragChatMessages");

      const welcome = $("#ragChatWelcome");

      const messageInput = $("#ragMessageInput");

      const uploadBtn = $("#ragUploadBtn");

      const imageInput = $("#ragImageInput");

      const imagePreview = $("#ragImagePreview");

      const previewImage = $("#ragPreviewImage");

      const imageName = $("#ragImageName");

      const removeImageBtn = $("#ragRemoveImage");

      const sendBtn = $("#ragSendBtn");

      const errorMessage = $("#ragChatError");


      /* RAG STATE */

      let selectedCourse = null;

      let selectedImage = null;

      let imageData = null;

      let imageLoading = false;

      let imageVersion = 0;

      let lastCourseButton = null;

      let coursesScrollPosition = 0;


      /* SEPARATE CHAT FOR EACH COURSE */

      const historyList = $("#ragHistoryList");

      const historySidebar = $("#ragHistorySidebar");

      const historyBack = $("#ragHistoryBack");

      const historyCourseName =
        $("#ragHistoryCourseName");


      function switchRagSidebar(isChatOpen) {

        document.body.classList.toggle(
          "rag-chat-open",
          isChatOpen
        );

        historySidebar.hidden = !isChatOpen;

        historyCourseName.textContent =
          isChatOpen && selectedCourse
            ? selectedCourse.title
            : "";

        historySidebar.classList.remove("open");

        refreshIcons();

      }


      historyBack.addEventListener("click", () => {

        showCourses();

      });

      const storageKey = "edusaas.rag.chats.v1";

      let activeChatId = null;

      let chats = [];

      try {

        const saved = JSON.parse(
          localStorage.getItem(storageKey) || "null"
        );

        if (Array.isArray(saved)) {

          chats = saved;

        } else {

          throw new Error("No saved history");

        }

      } catch {

        chats = [
          {
            id: "chat-001",
            courseId: "neural-networks",
            title: "Understanding Neural Networks",
            messages: [
              {
                role: "user",
                text: "What is a neural network?",
                time: "10:00 AM"
              },
              {
                role: "assistant",
                text: "A neural network is a model made of connected layers that learn patterns from data.",
                time: "10:00 AM"
              }
            ]
          },

          {
            id: "chat-002",
            courseId: "operating-systems",
            title: "Operating Systems Basics",
            messages: [
              {
                role: "user",
                text: "What is an operating system?",
                time: "10:15 AM"
              },
              {
                role: "assistant",
                text: "An operating system manages hardware and provides services to applications.",
                time: "10:15 AM"
              }
            ]
          },

          {
            id: "chat-003",
            courseId: "data-structures",
            title: "Data Structures Explained",
            messages: [
              {
                role: "user",
                text: "What is a stack?",
                time: "10:30 AM"
              },
              {
                role: "assistant",
                text: "A stack is a last-in, first-out data structure.",
                time: "10:30 AM"
              }
            ]
          }
        ];

      }


      /* SAVE CHAT HISTORY */

      function saveChats() {

        try {

          localStorage.setItem(
            storageKey,
            JSON.stringify(chats)
          );

        } catch (error) {

          console.warn(
            "Chat history could not be saved",
            error
          );

        }

      }


      /* UPDATE CHAT URL */

      function updateChatUrl(id) {

        const url = new URL(window.location.href);

        if (selectedCourse) {

          url.searchParams.set(
            "courseId",
            selectedCourse.id
          );

        } else {

          url.searchParams.delete("courseId");

        }

        if (id) {

          url.searchParams.set("chatId", id);

        } else {

          url.searchParams.delete("chatId");

        }

        if (url.href !== location.href) {

          history.pushState(null, "", url);

        }

      }


      /* RENDER CHAT HISTORY */

      function renderHistory() {

        historyList.replaceChildren();

        if (!selectedCourse) return;

        const courseChats = chats.filter(chat =>

          chat.courseId === selectedCourse.id &&
          chat.messages.length > 0

        );

        if (!courseChats.length) {

          historyList.append(
            make(
              "p",
              "rag-history-empty",
              "No conversations yet. Start a chat to see it here."
            )
          );

          return;

        }

        courseChats.forEach(chat => {

          const course = selectedCourse;

          const link = make(
            "a",
            "rag-history-item"
          );

          const url = new URL(location.href);

          url.searchParams.set(
            "courseId",
            course.id
          );

          url.searchParams.set(
            "chatId",
            chat.id
          );

          link.href = url.href;

          link.title = chat.title;

          link.append(
            makeIcon("message-square"),
            make("span", "", chat.title)
          );

          if (chat.id === activeChatId) {

            link.classList.add("active");

            link.setAttribute(
              "aria-current",
              "page"
            );

          }

          link.addEventListener("click", event => {

            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            ) return;

            event.preventDefault();

            openChat(course, chat.id);

          });

          historyList.append(link);

        });

        refreshIcons();

      }


      /* RESTORE CHAT FROM URL */

      function restoreChatFromUrl() {

        const params = new URLSearchParams(
          location.search
        );

        const requestedCourseId =
          params.get("courseId");

        const requestedChatId =
          params.get("chatId");

        const chat = chats.find(item =>

          item.id === requestedChatId &&
          (
            !requestedCourseId ||
            item.courseId === requestedCourseId
          )

        );

        const course = data.courses.find(item =>

          item.id === (
            requestedCourseId ||
            chat?.courseId
          )

        );

        if (course) {

          openChat(
            course,
            chat?.id || null
          );

        } else {

          showCourses();

        }

      }

      /* ==========================================
         RENDER ENROLLED COURSES
      ========================================== */

      function renderRagCourses(search = "") {

        grid.replaceChildren();

        const enrolledCourses = data.courses;

        const filteredCourses = enrolledCourses.filter(course =>

          `${course.title} ${course.category}`
            .toLowerCase()
            .includes(search.toLowerCase().trim())

        );

        setText(
          "#ragCourseCount",
          `${filteredCourses.length} courses`
        );

        const empty = $("#ragSearchEmpty");

        if (empty) {

          empty.hidden = filteredCourses.length > 0;

          empty.textContent = enrolledCourses.length === 0

            ? "You have no enrolled courses yet."

            : "No courses match your search.";

        }

        filteredCourses.forEach(course => {

          /* COURSE CARD */

          const card = make(
            "article",
            "rag-course-card"
          );


          /* COURSE IMAGE */

          const art = make(
            "div",
            "rag-course-image"
          );

          art.append(
            makeImage(course)
          );


          /* COURSE CONTENT */

          const body = make(
            "div",
            "rag-course-body"
          );

          const category = make(
            "span",
            "rag-course-category",
            course.category
          );

          const title = make(
            "h3",
            "",
            course.title
          );

          const description = make(
            "p",
            "",
            course.description
          );


          /* START CHAT BUTTON */

          const chatButton = make(
            "button",
            "rag-start-btn"
          );

          chatButton.type = "button";

          chatButton.setAttribute(
            "aria-label",
            `Start chat for ${course.title}`
          );

          chatButton.append(
            makeIcon("message-circle"),
            make("span", "", "Start Chat"),
            makeIcon("arrow-right")
          );


          /* OPEN CHAT IN SAME PAGE */

          chatButton.addEventListener(
            "click",
            () => {

              lastCourseButton = chatButton;

              openChat(course);

            }
          );


          /* APPEND CARD CONTENT */

          body.append(
            category,
            title,
            description,
            chatButton
          );

          card.append(
            art,
            body
          );

          grid.append(card);

        });

        refreshIcons();

      }


      /* ==========================================
         SIDEBAR ACTIVE STATE
      ========================================== */
      function keepAssistantActive() {
        updateActiveSidebar();
      }


      /* ==========================================
         OPEN CHAT
      ========================================== */

      function openChat(course, chatId = null) {

        if (!course) return;

        if (!coursesView.hidden) {

          coursesScrollPosition = window.scrollY;

        }

        selectedCourse = course;

        const existingChat = chats.find(chat =>

          chat.id === chatId &&
          chat.courseId === course.id

        );

        activeChatId = existingChat
          ? existingChat.id
          : null;

        updateChatUrl(activeChatId);

        switchRagSidebar(true);

        renderHistory();

        /* UPDATE COURSE HEADER */

        courseTitle.textContent =
          selectedCourse.title;

        courseId.textContent =
          `Course ID: ${selectedCourse.id}`;


        /* UPDATE PAGE TITLE */

        document.title =
          `${selectedCourse.title} | AI Assistant | EduSaaS`;


        /* SWITCH VIEWS */

        coursesView.hidden = true;

        chatView.hidden = false;


        /* SWITCH TOPBAR CONTENT */

        if (searchWrapper) {

          searchWrapper.hidden = true;

        }

        if (topbarTitle) {

          topbarTitle.hidden = false;

        }


        /* RESET COMPOSER */

        messageInput.value = "";

        clearImage();

        clearError();

        resizeTextarea();


        /* LOAD COURSE CONVERSATION */

        renderConversation();


        /* KEEP SIDEBAR ACTIVE */

        keepAssistantActive();


        /* CLOSE MOBILE SIDEBAR */

        setSidebar(false);

        setNotifications(false);


        /* SCROLL TO TOP */

        window.scrollTo({
          top: 0,
          behavior: "instant"
        });

        courseTitle.focus({
          preventScroll: true
        });

        refreshIcons();

        updateSendButton();

      }


      /* ==========================================
         BACK TO COURSES
      ========================================== */

      function showCourses() {

        const wasChatOpen = !chatView.hidden;


        /* SWITCH VIEWS */

        chatView.hidden = true;

        coursesView.hidden = false;


        /* RESTORE SEARCH */

        if (searchWrapper) {

          searchWrapper.hidden = false;

        }

        if (topbarTitle) {

          topbarTitle.hidden = true;

        }


        /* RESET CURRENT COURSE */

        selectedCourse = null;

        activeChatId = null;

        updateChatUrl(null);

        switchRagSidebar(false);

        renderHistory();

        messageInput.value = "";

        clearImage();

        clearError();


        /* RESET PAGE TITLE */

        document.title =
          "AI Assistant | EduSaaS";


        /* KEEP SIDEBAR ACTIVE */

        keepAssistantActive();

        setSidebar(false);

        setNotifications(false);

        refreshIcons();


        /* RESTORE COURSE POSITION */

        if (wasChatOpen) {

          window.scrollTo({
            top: coursesScrollPosition,
            behavior: "instant"
          });

          lastCourseButton?.focus({
            preventScroll: true
          });

        }

      }


      /* BACK BUTTON */

      backBtn.addEventListener(
        "click",
        showCourses
      );


      /* AI ASSISTANT SIDEBAR LINK */

      sidebarLink?.addEventListener("click", event => {

        const currentPage =
          window.location.pathname.split("/").pop();

        if (currentPage !== "aitutor.html") return;

        event.preventDefault();

        showCourses();

      });


      /* ==========================================
         SEARCH COURSES
      ========================================== */

      searchInput?.addEventListener(
        "input",
        event => {

          renderRagCourses(
            event.target.value
          );

        }
      );


      /* ==========================================
         CHAT ERROR
      ========================================== */

      function showError(text) {

        if (!errorMessage) return;

        errorMessage.textContent = text;

        errorMessage.hidden = false;

      }


      function clearError() {

        if (!errorMessage) return;

        errorMessage.textContent = "";

        errorMessage.hidden = true;

      }


      /* ==========================================
         SEND BUTTON STATE
      ========================================== */

      function updateSendButton() {

        const hasText =
          messageInput.value.trim().length > 0;

        const hasImage =
          Boolean(selectedImage && imageData);

        sendBtn.disabled =

          !selectedCourse ||

          imageLoading ||

          (!hasText && !hasImage);

      }


      /* ==========================================
         AUTO RESIZE TEXTAREA
      ========================================== */

      function resizeTextarea() {

        messageInput.style.height = "auto";

        messageInput.style.height =

          `${Math.min(messageInput.scrollHeight, 140)}px`;

      }


      messageInput.addEventListener(
        "input",
        () => {

          resizeTextarea();

          updateSendButton();

        }
      );


      /* ==========================================
         SCROLL CHAT
      ========================================== */

      function scrollToBottom() {

        messages.scrollTop =
          messages.scrollHeight;

      }


      /* ==========================================
         IMAGE UPLOAD
      ========================================== */

      uploadBtn.addEventListener(
        "click",
        () => {

          imageInput.click();

        }
      );


      /* CLEAR SELECTED IMAGE */

      function clearImage() {

        imageVersion++;

        selectedImage = null;

        imageData = null;

        imageLoading = false;

        imageInput.value = "";

        previewImage.removeAttribute("src");

        imageName.textContent = "";

        imagePreview.hidden = true;

        updateSendButton();

      }


      /* SELECT IMAGE */

      imageInput.addEventListener(
        "change",
        () => {

          const file = imageInput.files[0];

          if (!file || !selectedCourse) return;

          clearError();

          const allowedTypes = [

            "image/jpeg",

            "image/png",

            "image/webp"

          ];


          /* VALIDATE FILE TYPE */

          if (!allowedTypes.includes(file.type)) {

            clearImage();

            showError(
              "Please select a JPG, PNG or WEBP image."
            );

            return;

          }


          /* VALIDATE FILE SIZE */

          if (file.size > 10 * 1024 * 1024) {

            clearImage();

            showError(
              "Image size must not exceed 10 MB."
            );

            return;

          }


          /* IMAGE STATE */

          const version = ++imageVersion;

          selectedImage = file;

          imageData = null;

          imageLoading = true;

          imagePreview.hidden = true;

          updateSendButton();


          /* READ IMAGE */

          const reader = new FileReader();

          reader.onload = () => {

            if (version !== imageVersion) return;

            const imageCheck = new Image();

            imageCheck.onload = () => {

              if (version !== imageVersion) return;

              imageData = reader.result;

              previewImage.src = imageData;

              imageName.textContent = file.name;

              imagePreview.hidden = false;

              imageLoading = false;

              updateSendButton();

            };

            imageCheck.onerror = () => {

              if (version !== imageVersion) return;

              clearImage();

              showError(
                "This image could not be opened."
              );

            };

            imageCheck.src = reader.result;

          };


          reader.onerror = () => {

            if (version !== imageVersion) return;

            clearImage();

            showError(
              "Unable to open this image. Please try again."
            );

          };

          reader.readAsDataURL(file);

        }
      );


      /* REMOVE IMAGE */

      removeImageBtn.addEventListener(
        "click",
        () => {

          clearImage();

          clearError();

          messageInput.focus();

        }
      );


      /* ==========================================
         SUGGESTED QUESTIONS
      ========================================== */

      chatView.querySelectorAll(
        "[data-rag-prompt]"
      ).forEach(button => {

        button.addEventListener(
          "click",
          () => {

            messageInput.value =
              button.dataset.ragPrompt;

            resizeTextarea();

            updateSendButton();

            messageInput.focus();

          }
        );

      });


      /* ==========================================
         GET COURSE CONVERSATION
      ========================================== */

      function getConversation() {

        return chats.find(
          chat => chat.id === activeChatId
        )?.messages || [];

      }


      /* ==========================================
         CREATE MESSAGE ELEMENT
      ========================================== */

      function createMessageElement(message) {

        const row = make(
          "div",
          `rag-message-row ${message.role}`
        );


        /* ASSISTANT AVATAR */

        if (message.role === "assistant") {

          const avatar = make(
            "span",
            "rag-message-avatar"
          );

          avatar.append(
            makeIcon("bot")
          );

          row.append(avatar);

        }


        /* MESSAGE BUBBLE */

        const bubble = make(
          "div",
          "rag-message-bubble"
        );

        bubble.setAttribute(
          "aria-label",
          message.role === "user"
            ? "Your message"
            : "Assistant message"
        );


        /* MESSAGE IMAGE */

        if (message.image) {

          const image = document.createElement("img");

          image.alt = "Uploaded course question";

          image.addEventListener(
            "load",
            scrollToBottom
          );

          image.src = message.image;

          bubble.append(image);

        }


        /* MESSAGE TEXT */

        if (message.text) {

          const paragraph = make(
            "p",
            "",
            message.text
          );

          bubble.append(paragraph);

        }


        /* MESSAGE TIME */

        const time = make(
          "span",
          "rag-message-time",
          message.time
        );

        bubble.append(time);

        row.append(bubble);

        return row;

      }


      /* ==========================================
         ADD MESSAGE
      ========================================== */

      function addMessage(role, text, image = null) {

        if (!selectedCourse) return;

        /* CREATE CHAT ON FIRST MESSAGE */

        if (!activeChatId) {

          if (role !== "user") return;

          activeChatId = "chat-" + (
            globalThis.crypto?.randomUUID?.() ||
            Date.now() + "-" +
            Math.random().toString(36).slice(2)
          );

          chats.unshift({

            id: activeChatId,

            courseId: selectedCourse.id,

            title:
              text.trim().slice(0, 55) ||
              "Image question",

            messages: []

          });

          updateChatUrl(activeChatId);

        }

        const message = {

          role,

          text,

          image,

          time: new Intl.DateTimeFormat(
            "en",
            {
              hour: "numeric",
              minute: "2-digit"
            }
          ).format(new Date())

        };


        /* SAVE IN CURRENT COURSE CHAT */

        const conversation = getConversation();

        const chat = chats.find(
          item => item.id === activeChatId
        );

        if (
          chat &&
          role === "user" &&
          !conversation.length
        ) {

          chat.title =
            text.trim().slice(0, 55) ||
            "Image question";

        }

        conversation.push(message);

        saveChats();

        renderHistory();


        /* HIDE WELCOME SCREEN */

        welcome.hidden = true;


        /* DISPLAY MESSAGE */

        messages.append(
          createMessageElement(message)
        );

        refreshIcons();

        scrollToBottom();

      }


      /* ==========================================
         RENDER COURSE CONVERSATION
      ========================================== */

      function renderConversation() {

        messages.querySelectorAll(
          ".rag-message-row"
        ).forEach(message => {

          message.remove();

        });

        const conversation = getConversation();

        welcome.hidden =
          conversation.length > 0;

        conversation.forEach(message => {

          messages.append(
            createMessageElement(message)
          );

        });

        refreshIcons();

        scrollToBottom();

      }


      /* ==========================================
         DEMO ASSISTANT MESSAGE
      ========================================== */

      function getDemoReply(hasImage) {

        if (hasImage) {

          return "Your image has been added to the conversation. This is a preview of the image chat experience.";

        }

        return `Welcome to your ${selectedCourse.title} learning space! Your message has been added to this demo conversation.`;

      }


      /* ==========================================
         SEND MESSAGE
      ========================================== */

      form.addEventListener(
        "submit",
        event => {

          event.preventDefault();

          if (!selectedCourse || imageLoading) return;

          const text =
            messageInput.value.trim();

          const image = imageData;

          if (!text && !image) return;

          clearError();


          /* USER MESSAGE */

          addMessage(
            "user",
            text,
            image
          );


          /* RESET INPUT */

          messageInput.value = "";

          clearImage();

          resizeTextarea();

          updateSendButton();


          /* ASSISTANT DEMO MESSAGE */

          addMessage(
            "assistant",
            getDemoReply(Boolean(image))
          );

          messageInput.focus();

        }
      );


      /* ==========================================
         ENTER TO SEND
      ========================================== */

      messageInput.addEventListener(
        "keydown",
        event => {

          if (

            event.key === "Enter" &&

            !event.shiftKey &&

            !event.isComposing

          ) {

            event.preventDefault();

            if (!sendBtn.disabled) {

              form.requestSubmit();

            }

          }

        }
      );


      newChatBtn.addEventListener("click", () => {

        if (!selectedCourse) return;

        openChat(selectedCourse);

        messageInput.focus();

      });

      /* ==========================================
         INITIAL RAG STATE
      ========================================== */

      renderRagCourses();

      renderHistory();

      restoreChatFromUrl();

      window.addEventListener(
        "popstate",
        restoreChatFromUrl
      );

      updateSendButton();

    }


    /* ==========================================
       INITIAL RENDER
    ========================================== */

    refreshIcons();

    renderFeatured();

    renderPlan();

    renderCourses();

    renderProgress();

    renderAssessments();

    renderNotifications();

    initRagAssistant();

    refreshIcons();

  }).catch((error) => {
    console.error("Unable to initialize the student dashboard layouts:", error);
  });
});
/* =========================================
   EduSaaS - Shared Email Verification Page
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  if (!document.body.classList.contains(
    "verification-page"
  )) return;

  const title = document.getElementById(
    "emailConfirmationTitle"
  );

  const eyebrow = document.getElementById(
    "verificationEyebrow"
  );

  const description = document.getElementById(
    "verificationDescription"
  );

  const emailAddress = document.getElementById(
    "confirmationEmailAddress"
  );

  const feedback = document.getElementById(
    "confirmationFeedback"
  );

  const resendButton = document.getElementById(
    "resendConfirmationBtn"
  );

  const openEmailButton = document.getElementById(
    "openEmailAppBtn"
  );

  let verificationData;
  let account;

  try {

    verificationData = JSON.parse(
      sessionStorage.getItem(
        "edusaas.verification"
      ) || "null"
    );

    if (verificationData?.email) {

      account = eduVerification.getAccount(
        verificationData.email
      );

    }

  } catch (error) {

    window.location.replace("Login.html");
    return;

  }

  if (
    !verificationData?.email ||
    !account ||
    account.emailVerified === true
  ) {

    window.location.replace("Login.html");
    return;

  }

  const email = verificationData.email;

  emailAddress.textContent = email;

  /* Coming from Login */

  if (verificationData.source === "login") {

    eyebrow.textContent = "ACCOUNT ACTIVATION";

    title.textContent = "Email not verified";

    description.textContent =
      "Your account has not been activated yet. Please verify your email address before logging in.";

  } else {

    /* Coming from Signup */

    eyebrow.textContent = "ONE LAST STEP";

    title.textContent = "Check your inbox!";

    description.textContent =
      "Your account has been created. Please verify your email address to activate your account.";

  }

  /* Email Provider */

  const domain = email.split("@")[1];

  let emailUrl = "https://mail.google.com/";

  if (
    ["outlook.com", "hotmail.com", "live.com"]
      .includes(domain)
  ) {

    emailUrl = "https://outlook.live.com/mail/";

  } else if (
    ["yahoo.com", "yahoo.co.uk"]
      .includes(domain)
  ) {

    emailUrl = "https://mail.yahoo.com/";

  } else if (
    ["icloud.com", "me.com", "mac.com"]
      .includes(domain)
  ) {

    emailUrl = "https://www.icloud.com/mail/";

  }

  openEmailButton.href = emailUrl;

  /* Demo Feedback */

  feedback.textContent =
    "Demo mode: Email verification is not connected yet. No email has been sent.";

  /* Resend Confirmation */

  resendButton.addEventListener("click", () => {

    feedback.textContent =
      "Resending is not connected yet. No email has been sent.";

  });

});

(() => {
  "use strict";

  const mathLiveVersion = "0.111.4";
  const mathLiveScript = `https://unpkg.com/mathlive@${mathLiveVersion}/mathlive.min.js`;
  const mathLiveStyles = `https://unpkg.com/mathlive@${mathLiveVersion}/mathlive-static.css`;
  let mathLivePromise;
  let mathLiveStylePromise;
  let mathDialog;
  let mathBackdrop;
  let mathField;
  let fallbackInput;
  let mathStatus;
  let removeEquationButton;
  let activeTarget;
  let activeRange;
  let keyboardGeometryInitialized = false;
  let mathInitializationSettled = false;
  let mathInitializationError = null;
  const savedSelections = new WeakMap();

  function loadMathLive() {
    if (mathLivePromise) return mathLivePromise;
    mathLivePromise = Promise.all([
      loadMathLiveStyles(),
      new Promise((resolve, reject) => {
        if (customElements.get("math-field")) {
          resolve();
          return;
        }
        const existingScript = document.querySelector(`script[src="${mathLiveScript}"]`);
        if (existingScript) {
          existingScript.addEventListener("load", resolve, { once: true });
          existingScript.addEventListener("error", () => reject(new Error("MathLive could not be loaded.")), { once: true });
          return;
        }
        const script = document.createElement("script");
        script.src = mathLiveScript;
        script.async = true;
        script.onload = resolve;
        script.onerror = () => {
          script.remove();
          reject(new Error("MathLive could not be loaded."));
        };
        document.head.append(script);
      })
    ]).then(() => customElements.whenDefined("math-field")).catch((error) => {
      mathLivePromise = null;
      throw error;
    });
    return mathLivePromise;
  }

  function loadMathLiveStyles() {
    if (mathLiveStylePromise) return mathLiveStylePromise;
    const existing = document.querySelector(`link[href="${mathLiveStyles}"]`);
    if (existing?.sheet) {
      mathLiveStylePromise = Promise.resolve();
      return mathLiveStylePromise;
    }
    mathLiveStylePromise = new Promise((resolve, reject) => {
      const stylesheet = existing || document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = mathLiveStyles;
      stylesheet.addEventListener("load", resolve, { once: true });
      stylesheet.addEventListener("error", () => reject(new Error("MathLive styles could not be loaded.")), { once: true });
      if (!existing) document.head.append(stylesheet);
    }).catch((error) => {
      mathLiveStylePromise = null;
      throw error;
    });
    return mathLiveStylePromise;
  }

  function closeMathEditor() {
    hideMathMenu();
    window.mathVirtualKeyboard?.hide();
    mathDialog?.close();
  }

  function getOpenMathMenu() {
    const menu = mathField?.shadowRoot?.querySelector('[part~="ui-menu-container"]');
    return menu?.matches(":popover-open") ? menu : null;
  }

  function hideMathMenu() {
    if (!getOpenMathMenu()) return;
    const menuController = mathField?._mathfield?._menu;
    if (typeof menuController?.hide !== "function") {
      throw new Error("MathLive's menu controller is unavailable.");
    }
    // The pinned MathLive controller owns popover and shared-scrim cleanup.
    menuController.hide();
  }

  function getActionAtPoint(x, y) {
    return [...(mathDialog?.querySelectorAll(".edu-math-actions button:not([hidden])") || [])]
      .find((button) => {
        const rect = button.getBoundingClientRect();
        return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
      });
  }

  function getMathFieldControlAtPoint(x, y) {
    return [...(mathField?.shadowRoot?.querySelectorAll('[part~="menu-toggle"], [part~="virtual-keyboard-toggle"]') || [])]
      .find((control) => {
        const rect = control.getBoundingClientRect();
        return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
      });
  }

  function dismissMathMenuForAction(event) {
    if (!mathDialog?.open) return;
    const control = getMathFieldControlAtPoint(event.clientX, event.clientY);
    if (
      window.mathVirtualKeyboard?.visible &&
      control?.getAttribute("part")?.includes("menu-toggle")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.mathVirtualKeyboard.hide();
      mathField.focus();
      mathField.showMenu();
      return;
    }
    const menu = getOpenMathMenu();
    if (!menu || !event.composedPath().includes(mathField)) return;
    const clickedMenuItem = event.composedPath().some(
      (target) => target instanceof Element && target.getAttribute("role")?.startsWith("menuitem")
    );
    if (clickedMenuItem) return;
    const action = getActionAtPoint(event.clientX, event.clientY);
    event.preventDefault();
    event.stopImmediatePropagation();
    hideMathMenu();
    if (control?.getAttribute("part")?.includes("virtual-keyboard-toggle")) {
      mathField.focus();
      if (window.mathVirtualKeyboard.visible) window.mathVirtualKeyboard.hide();
      else window.mathVirtualKeyboard.show();
    } else if (control) {
      mathField.focus();
    } else if (action) {
      action.click();
    } else if (!control) {
      const dialogRect = mathDialog.getBoundingClientRect();
      if (
        event.clientX < dialogRect.left ||
        event.clientX > dialogRect.right ||
        event.clientY < dialogRect.top ||
        event.clientY > dialogRect.bottom
      ) {
        closeMathEditor();
      } else {
        mathField.focus();
      }
    }
  }

  function updateKeyboardGeometry() {
    if (!window.mathVirtualKeyboard) return;
    const height = window.mathVirtualKeyboard.visible
      ? window.mathVirtualKeyboard.boundingRect.height
      : 0;
    document.documentElement.style.setProperty("--edu-math-keyboard-height", `${height}px`);
  }

  function getDialog() {
    if (mathDialog) return mathDialog;
    mathBackdrop = document.createElement("div");
    mathBackdrop.className = "edu-math-backdrop";
    mathBackdrop.hidden = true;
    mathBackdrop.setAttribute("aria-hidden", "true");
    mathBackdrop.addEventListener("click", closeMathEditor);
    mathDialog = document.createElement("dialog");
    mathDialog.className = "edu-math-editor";
    mathDialog.setAttribute("aria-labelledby", "eduMathEditorTitle");
    mathDialog.setAttribute("aria-modal", "true");
    const heading = document.createElement("h2");
    heading.id = "eduMathEditorTitle";
    heading.textContent = "Insert mathematical equation";
    const description = document.createElement("p");
    description.textContent = "Use the math keyboard to write an equation. This tool does not calculate or solve it.";
    mathField = document.createElement("math-field");
    mathField.className = "edu-math-editor-field";
    mathField.setAttribute("virtual-keyboard-mode", "onfocus");
    mathField.setAttribute("aria-label", "Mathematical equation");
    fallbackInput = document.createElement("textarea");
    fallbackInput.className = "form-control edu-math-fallback";
    fallbackInput.setAttribute("aria-label", "Equation LaTeX source");
    fallbackInput.placeholder = "Enter equation in LaTeX, for example: \\frac{a}{b}";
    fallbackInput.hidden = true;
    mathStatus = document.createElement("p");
    mathStatus.className = "edu-math-status";
    mathStatus.setAttribute("role", "status");
    const actions = document.createElement("div");
    actions.className = "edu-math-actions";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn btn-secondary";
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", closeMathEditor);
    removeEquationButton = document.createElement("button");
    removeEquationButton.type = "button";
    removeEquationButton.className = "btn btn-secondary";
    removeEquationButton.textContent = "Remove equation";
    removeEquationButton.hidden = true;
    removeEquationButton.addEventListener("click", deleteActiveEquation);
    const insert = document.createElement("button");
    insert.type = "button";
    insert.className = "btn btn-primary";
    insert.textContent = "Insert equation";
    insert.addEventListener("click", insertEquation);
    actions.append(removeEquationButton, cancel, insert);
    mathDialog.append(heading, description, mathField, fallbackInput, mathStatus, actions);
    mathField.setAttribute("virtual-keyboard-mode", "manual");
    mathDialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMathEditor();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...mathDialog.querySelectorAll("button:not([disabled]), textarea:not([hidden]), math-field:not([hidden])")];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    mathDialog.addEventListener("close", () => {
      window.mathVirtualKeyboard?.hide();
      mathBackdrop.hidden = true;
      activeTarget?.focus();
    });
    document.addEventListener("pointerdown", dismissMathMenuForAction, true);
    document.body.append(mathBackdrop, mathDialog);
    return mathDialog;
  }

  function getMathAtomLatex(atom) {
    return atom.dataset.latex || atom.value || atom.textContent || "";
  }

  function createMathAtom(latex) {
    const atom = document.createElement(customElements.get("math-field") ? "math-field" : "span");
    atom.className = customElements.get("math-field") ? "edu-math-inline" : "edu-math-inline-fallback";
    atom.dataset.eduMathAtom = "true";
    atom.dataset.latex = latex;
    atom.setAttribute("contenteditable", "false");
    atom.tabIndex = 0;
    atom.setAttribute("aria-label", "Mathematical expression");
    if (atom.localName === "math-field") {
      atom.setAttribute("read-only", "");
      atom.setAttribute("virtual-keyboard-mode", "off");
      atom.value = latex;
    } else {
      atom.textContent = "Mathematical expression";
      atom.title = "Mathematical expression";
    }
    return atom;
  }

  function upgradeMathAtoms() {
    if (!customElements.get("math-field")) return;
    document.querySelectorAll(".edu-math-inline-fallback[data-edu-math-atom]").forEach((fallback) => {
      fallback.replaceWith(createMathAtom(getMathAtomLatex(fallback)));
    });
  }

  function initializeInlineMathFields() {
    document.querySelectorAll("math-field.edu-math-preview:not([data-math-initialized])").forEach((field) => {
      const latex = field.textContent || "";
      field.value = latex;
      field.replaceChildren();
      field.dataset.mathInitialized = "true";
    });
  }

  function appendTextWithBreaks(container, text) {
    String(text).replace(/\r\n?/g, "\n").split("\n").forEach((line, index) => {
      if (index) container.append(document.createElement("br"));
      if (line) container.append(document.createTextNode(line));
    });
  }

  function renderEditableField(field, value) {
    field.replaceChildren();
    const source = String(value ?? "");
    const pattern = /\\\(([\s\S]+?)\\\)/g;
    let offset = 0;
    let match;
    while ((match = pattern.exec(source))) {
      appendTextWithBreaks(field, source.slice(offset, match.index));
      field.append(createMathAtom(match[1]));
      offset = pattern.lastIndex;
    }
    appendTextWithBreaks(field, source.slice(offset));
  }

  function insertPlainTextAtSelection(field, text) {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !field.contains(selection.anchorNode)) return;
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const fragment = document.createDocumentFragment();
    appendTextWithBreaks(fragment, text);
    const lastNode = fragment.lastChild;
    range.insertNode(fragment);
    if (lastNode) range.setStartAfter(lastNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function serializeEditableField(field) {
    function serialize(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
      if (node.nodeType !== Node.ELEMENT_NODE) return "";
      if (node.matches("[data-edu-math-atom]")) return `\\(${getMathAtomLatex(node)}\\)`;
      if (node.tagName === "BR") return "\n";
      return [...node.childNodes].map(serialize).join("");
    }
    return [...field.childNodes].map(serialize).join("");
  }

  function createEditableField(value, attrs = {}) {
    const field = document.createElement("div");
    field.className = "form-control edu-math-rich-editor";
    field.contentEditable = "true";
    field.setAttribute("role", "textbox");
    field.setAttribute("spellcheck", "true");
    Object.entries(attrs).forEach(([name, attrValue]) => field.setAttribute(name, attrValue));
    renderEditableField(field, value);

    const captureSelection = () => {
      const selection = window.getSelection();
      if (selection?.rangeCount && field.contains(selection.anchorNode)) {
        savedSelections.set(field, selection.getRangeAt(0).cloneRange());
      }
    };
    field.addEventListener("mouseup", captureSelection);
    field.addEventListener("keyup", captureSelection);
    field.addEventListener("blur", captureSelection);
    field.addEventListener("pointerdown", (event) => {
      const atom = event.target.closest?.("[data-edu-math-atom]");
      if (atom && field.contains(atom)) event.preventDefault();
    }, true);
    field.addEventListener("click", (event) => {
      const atom = event.target.closest?.("[data-edu-math-atom]");
      if (atom && field.contains(atom)) openMathEditor(field, { atom, latex: getMathAtomLatex(atom) });
    }, true);
    field.addEventListener("keydown", (event) => {
      const atom = event.target.closest?.("[data-edu-math-atom]");
      if (atom && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        openMathEditor(field, { atom, latex: getMathAtomLatex(atom) });
        return;
      }
      if (event.key !== "Enter") return;
      event.preventDefault();
      const selection = window.getSelection();
      if (!selection?.rangeCount) return;
      const range = selection.getRangeAt(0);
      if (!field.contains(range.startContainer)) return;
      range.deleteContents();
      const lineBreak = document.createElement("br");
      range.insertNode(lineBreak);
      range.setStartAfter(lineBreak);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    field.addEventListener("paste", (event) => {
      event.preventDefault();
      const text = event.clipboardData?.getData("text/plain") || "";
      insertPlainTextAtSelection(field, text);
    });
    field.addEventListener("drop", (event) => {
      event.preventDefault();
      insertPlainTextAtSelection(field, event.dataTransfer?.getData("text/plain") || "");
    });
    return field;
  }

  function getInsertionRange(target) {
    const selection = window.getSelection();
    if (selection?.rangeCount && target.contains(selection.anchorNode)) {
      return selection.getRangeAt(0).cloneRange();
    }
    const saved = savedSelections.get(target);
    if (saved && target.contains(saved.startContainer)) return saved.cloneRange();
    const range = document.createRange();
    range.selectNodeContents(target);
    range.collapse(false);
    return range;
  }

  function openMathEditor(target, range) {
    activeTarget = target;
    activeRange = range;
    hideMathMenu();
    window.mathVirtualKeyboard?.hide();
    const dialog = getDialog();
    removeEquationButton.hidden = !range.atom;
    fallbackInput.hidden = true;
    mathField.hidden = false;
    mathStatus.textContent = "Preparing mathematical input…";
    if (!dialog.open) {
      mathBackdrop.hidden = false;
      dialog.show();
    }
    if (mathInitializationError) {
      mathField.hidden = true;
      fallbackInput.hidden = false;
      fallbackInput.value = range.latex || "";
      mathStatus.textContent = `${mathInitializationError.message} Enter LaTeX below or cancel to continue editing normally.`;
      fallbackInput.focus();
      return;
    }
    if (mathInitializationSettled) {
      document.body.style.setProperty("--keyboard-zindex", "10002");
      window.mathVirtualKeyboard.container = document.body;
      if (!keyboardGeometryInitialized) {
        window.mathVirtualKeyboard.addEventListener("geometrychange", updateKeyboardGeometry);
        keyboardGeometryInitialized = true;
      }
      mathField.setAttribute("virtual-keyboard-mode", "manual");
      mathField.value = range.latex || "";
      mathStatus.textContent = "Equation editor ready.";
      mathField.focus();
    }
  }

  function prepare() {
    getDialog();
    return loadMathLive().then(async () => {
      upgradeMathAtoms();
      initializeInlineMathFields();
      if (mathField.updateComplete) await mathField.updateComplete;
      return mathDialog;
    });
  }

  function settleInitialization(error = null) {
    mathInitializationError = error;
    mathInitializationSettled = true;
    document.querySelectorAll(".edu-math-trigger").forEach((button) => {
      button.disabled = false;
    });
  }

  function insertEquation() {
    if (!activeTarget || !activeRange) return;
    const latex = fallbackInput.hidden ? mathField.value : fallbackInput.value;
    if (!latex.trim()) {
      mathStatus.textContent = "Enter an equation before inserting.";
      return;
    }
    const atom = createMathAtom(latex);
    if (activeRange.atom?.isConnected) {
      activeRange.atom.replaceWith(atom);
    } else {
      const range = activeRange.range.cloneRange();
      range.deleteContents();
      range.insertNode(atom);
      range.setStartAfter(atom);
      range.collapse(true);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      savedSelections.set(activeTarget, range.cloneRange());
    }
    activeTarget.dispatchEvent(new Event("input", { bubbles: true }));
    closeMathEditor();
  }

  function deleteActiveEquation() {
    if (!activeRange?.atom?.isConnected) return;
    activeRange.atom.remove();
    activeTarget.dispatchEvent(new Event("input", { bubbles: true }));
    closeMathEditor();
  }

  function createButton(target, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "edu-math-trigger";
    button.disabled = !mathInitializationSettled;
    button.setAttribute("aria-label", `Insert a mathematical equation in ${label}`);
    button.title = "Insert mathematical equation";
    const mathIcon = document.createElement("i");
    mathIcon.setAttribute("data-lucide", "calculator");
    mathIcon.setAttribute("aria-hidden", "true");
    button.append(mathIcon);
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      savedSelections.set(target, getInsertionRange(target));
    });
    button.addEventListener("click", () => {
      openMathEditor(target, { range: getInsertionRange(target), latex: "" });
    });
    return button;
  }

  function renderInlineMath(container, value) {
    const text = String(value ?? "");
    const pattern = /\\\(([\s\S]+?)\\\)/g;
    let offset = 0;
    let match;
    while ((match = pattern.exec(text))) {
      if (match.index > offset) container.append(document.createTextNode(text.slice(offset, match.index)));
      const fallbackContent = match[1];
      const math = document.createElement("math-field");
      math.className = "edu-math-preview";
      math.setAttribute("read-only", "");
      math.setAttribute("virtual-keyboard-mode", "off");
      math.setAttribute("contenteditable", "false");
      if (customElements.get("math-field")) {
        math.value = fallbackContent;
        math.dataset.mathInitialized = "true";
      } else {
        math.textContent = fallbackContent;
      }
      container.append(math);
      offset = pattern.lastIndex;
      if (!customElements.get("math-field")) {
        void loadMathLive().then(initializeInlineMathFields).catch(() => {
          const fallback = document.createElement("span");
          fallback.className = "edu-math-preview-fallback";
          fallback.textContent = "Mathematical expression unavailable";
          math.replaceWith(fallback);
        });
      }
    }
    if (offset < text.length) container.append(document.createTextNode(text.slice(offset)));
  }

  window.eduMathInput = Object.freeze({
    load: loadMathLive,
    prepare,
    settleInitialization,
    createField: createEditableField,
    serializeField: serializeEditableField,
    createButton,
    renderInline: renderInlineMath
  });
})();

/* =========================================
   Teacher Assessment Workspace
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (!document.body.classList.contains("assessment-page")) return;

  void window.eduMathInput.prepare().then(() => {
    window.eduMathInput.settleInitialization();
  }).catch((error) => {
    window.eduMathInput.settleInitialization(error);
    console.warn("MathLive could not be prepared; equation fields will remain editable as text.", error);
  });
  const ready = window.eduLayouts?.ready || Promise.resolve();
  ready.then(initTeacherAssessment).catch((error) => {
    console.error("Unable to initialize the teacher assessment page:", error);
    const feedback = document.getElementById("assessmentFeedback");
    if (feedback) feedback.textContent = "The shared layout could not be initialized. Refresh the page and try again.";
  });
});

function initTeacherAssessment() {
  if (document.body.dataset.assessmentInitialized === "true") return;
  document.body.dataset.assessmentInitialized = "true";

  const api = window.eduApi?.assessment;
  const $ = (selector, root = document) => root.querySelector(selector);
  const byId = (id) => document.getElementById(id);
  const el = (tag, attrs = {}, children = []) => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      if (key === "text") node.textContent = value;
      else if (key === "className") node.className = value;
      else if (key === "value") node.value = value;
      else if (key === "checked" || key === "disabled" || key === "required" || key === "open") node[key] = value;
      else if (key.startsWith("on")) return;
      else node.setAttribute(key, String(value));
    });
    (Array.isArray(children) ? children : [children]).forEach((child) => {
      if (child instanceof Node) node.append(child);
      else if (child !== null && child !== undefined) node.append(document.createTextNode(String(child)));
    });
    return node;
  };
  const icon = (name) => {
    const item = el("i", { "data-lucide": name, "aria-hidden": "true" });
    return item;
  };
  const button = (label, action, iconName, className = "btn btn-secondary") =>
    el("button", { type: "button", className, "data-action": action },
      [icon(iconName), document.createTextNode(` ${label}`)]);
  const labelField = (label, control, hint) => {
    const isMathField = control.classList.contains("edu-math-input");

    const wrap = el(isMathField ? "div" : "label", {
      className: "as-field"
    });

    wrap.append(
      el("span", {
        className: "as-field-label",
        text: label
      }),
      control
    );

    if (hint) {
      wrap.append(
        el("small", {
          className: "as-field-hint",
          text: hint
        })
      );
    }

    return wrap;
  };
  const input = (label, value, attrs = {}) => labelField(label, el("input", {
    className: "form-control",
    value: value ?? "",
    ...attrs
  }));
  const select = (label, value, choices, attrs = {}) => {
    const control = el("select", { className: "form-control", ...attrs });
    choices.forEach(([optionValue, optionLabel]) => {
      const option = el("option", { value: optionValue, text: optionLabel });
      option.selected = String(value) === String(optionValue);
      control.append(option);
    });
    return labelField(label, control);
  };
  const textarea = (label, value, attrs = {}) => {
    const control = el("textarea", { className: "form-control", ...attrs });
    control.value = value ?? "";
    return labelField(label, control);
  };
  const refreshIcons = () => window.lucide?.createIcons?.();
  const localId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const setFeedback = (message = "", type = "info") => {
    const region = byId("assessmentFeedback");
    region.textContent = message;
    region.dataset.type = type;
  };
  const humanSize = (size) => {
    if (!size) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const index = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
    return `${(size / (1024 ** index)).toFixed(index ? 1 : 0)} ${units[index]}`;
  };
  const defaultAssessment = (method) => ({
    id: null,
    title: "",
    courseId: "",
    method,
    questionType: "mcq",
    questionCount: 5,
    mcqCount: 3,
    essayCount: 2,
    difficulty: "Medium",
    mcqMarks: 1,
    essayMarks: 5,
    marksPerQuestion: 1,
    duration_min: 60,
    pass_marks: 1,
    max_attempt: 1,
    shuffle_question: false,
    shuffle_option: false,
    start_date_time: "",
    instructions: "",
    pastedText: "",
    lectureIds: [],
    materials: [],
    questions: [],
    showRubricToStudents: false,
    gradingMethod: "manual",
    status: "draft"
  });

  let courses = [];
  let lectures = [];
  let assessment = null;
  let originalFile = null;
  let builderVisible = false;
  let saving = false;
  let searchTerm = "";
  const expandedQuestions = new Set();
  const workspace = byId("assessmentWorkspace");
  const workspaceContent = byId("workspaceContent");
  const questionList = byId("assessmentQuestionList");
  const summary = byId("assessmentSummary");
  const savedList = byId("savedAssessmentList");
  const previewDialog = byId("assessmentPreview");
  const previewContent = byId("previewContent");

  function ensureEditable() {
    if (!assessment) return false;
    if (assessment.status === "published") {
      setFeedback("Published assessments are read-only. Duplicate one to make changes.", "error");
      return false;
    }
    return true;
  }

  function questionTemplate(type, origin = "manual") {
    const question = {
      id: localId("question"),
      type,
      text: "",
      image: "",
      topic: "",
      difficulty: assessment?.difficulty || "Medium",
      marks: Number(type === "mcq" ? assessment?.mcqMarks : assessment?.essayMarks) || 1,
      options: type === "mcq" ? ["", "", "", ""].map((text) => ({ id: localId("option"), text })) : [],
      correctIndex: null,
      explanation: "",
      modelAnswer: "",
      rubric: type === "essay" ? [{
        id: localId("criterion"),
        name: "",
        evaluates: "",
        marks: Number(assessment?.essayMarks) || 1,
        keyPoints: "",
        fullCredit: "",
        partialCredit: "",
        noCredit: ""
      }] : [],
      origin,
      needsReview: origin !== "manual"
    };
    return question;
  }

  function captureForm(form) {
    const data = new FormData(form);
    if (form.elements.namedItem("duration_min")) {

      assessment.duration_min =
        Number(data.get("duration_min"));

      assessment.pass_marks =
        Number(data.get("pass_marks"));

      assessment.max_attempt =
        Number(data.get("max_attempt"));

      assessment.shuffle_question =
        data.has("shuffle_question");

      assessment.shuffle_option =
        data.has("shuffle_option");

      assessment.start_date_time =
        data.get("start_date_time") || "";

    }
    for (const [key, value] of data.entries()) {
      if ([
        "duration_min",
        "pass_marks",
        "max_attempt",
        "shuffle_question",
        "shuffle_option",
        "start_date_time"
      ].includes(key)) continue;
      if (key === "lectureIds") continue;
      if (key.endsWith("Count") || key.endsWith("Marks") || key === "questionCount" || key === "marksPerQuestion") {
        assessment[key] = Number(value);
      } else {
        assessment[key] = value;
      }
    }
    const selected = form.querySelectorAll('input[name="lectureIds"]:checked');
    assessment.lectureIds = Array.from(selected, (item) => item.value);
    if (assessment.questionType !== "mixed") {
      assessment.mcqCount = assessment.questionType === "mcq" ? Number(assessment.questionCount) : 0;
      assessment.essayCount = assessment.questionType === "essay" ? Number(assessment.questionCount) : 0;
    }
  }

  function fillCourseOptions(control) {
    const placeholder = el("option", { value: "", text: "Select a course" });
    control.append(placeholder);
    courses.forEach((course) => control.append(el("option", {
      value: course.id,
      text: course.name
    })));
  }

  function renderMethodForm() {
    workspaceContent.replaceChildren();
    workspaceContent.hidden = false;
    questionList.replaceChildren();
    questionList.hidden = true;
    summary.hidden = true;
    builderVisible = false;
    workspace.hidden = false;
    byId("assessmentCreation").hidden = true;
    updateActionVisibility();
    const methodNames = { upload: "Upload Existing Assessment", manual: "Create Manually", ai: "Generate with AI" };
    byId("workspaceTitle").textContent = methodNames[assessment.method];
    byId("workspaceDescription").textContent = assessment.method === "ai"
      ? "AI generation is simulated. Review generated content before use."
      : assessment.method === "upload"
        ? "Upload a document to create editable sample questions for teacher review."
        : "Configure your assessment, then build and edit its questions.";
    const form = el("form", { className: "as-config-form", "data-config-form": "true" });
    form.addEventListener("submit", (event) => event.preventDefault());
    form.append(input("Assessment title", assessment.title, {
      name: "title", required: true, placeholder: "e.g. Unit 1 Review"
    }));
    const courseControl = el("select", { className: "form-control", name: "courseId", required: true });
    fillCourseOptions(courseControl);
    courseControl.value = assessment.courseId;
    form.append(labelField(
      assessment.method === "ai" ? "Existing courses" : "Course",
      courseControl
    ));

    if (assessment.method === "upload") {
      form.append(input("Approximate sample question count", assessment.questionCount, {
        type: "number", name: "questionCount", min: "1", max: "5", value: assessment.questionCount
      }));
      form.append(uploadZone("assessment"));
      form.append(el("p", {
        className: "as-note",
        text: `Mock extraction only. Supported: ${api.config.supportedAssessmentFormats.join(", ").toUpperCase()}. No document contents are extracted.`
      }));
      form.append(el("div", { className: "as-actions" }, [
        button("Extract Questions", "extract-questions", "scan-text", "btn btn-primary"),
        button("Cancel", "cancel-workflow", "x")
      ]));
    } else {
      const type = el("select", { className: "form-control", name: "questionType" });
      [["mcq", "MCQ"], ["essay", "Essay"], ["mixed", "Mixed"]].forEach(([value, name]) =>
        type.append(el("option", { value, text: name })));
      type.value = assessment.questionType;
      form.append(labelField("Question type", type));
      form.append(select("Difficulty", assessment.difficulty, [
        ["Easy", "Easy"], ["Medium", "Medium"], ["Hard", "Hard"]
      ], { name: "difficulty" }));
      if (assessment.questionType === "mixed") {
        form.append(input("MCQ question count", assessment.mcqCount, {
          type: "number", name: "mcqCount", min: "0", max: assessment.method === "ai" ? "10" : undefined
        }));
        form.append(input("MCQ marks per question", assessment.mcqMarks, {
          type: "number", name: "mcqMarks", min: "1", step: "1"
        }));
        form.append(input("Essay question count", assessment.essayCount, {
          type: "number", name: "essayCount", min: "0", max: assessment.method === "ai" ? "10" : undefined
        }));
        form.append(input("Essay marks per question", assessment.essayMarks, {
          type: "number", name: "essayMarks", min: "1", step: "1"
        }));
      } else {
        form.append(input("Number of questions", assessment.questionCount, {
          type: "number", name: "questionCount", min: "1", max: assessment.method === "ai" ? "10" : undefined
        }));
        const marksName = assessment.questionType === "mcq" ? "mcqMarks" : "essayMarks";
        const marksValue = assessment.questionType === "mcq" ? assessment.mcqMarks : assessment.essayMarks;
        form.append(input("Marks per question", marksValue, {
          type: "number", name: marksName, min: "1", step: "1"
        }));
      }
      if (assessment.method === "ai") {

        form.append(el("h3", {
          className: "as-subheading",
          text: "Course content"
        }));

        const lectureGroup = el("fieldset", {
          className: "as-lecture-list"
        });

        lectureGroup.append(el("legend", {
          text: "Select lectures"
        }));

        const availableLectures = lectures.filter(
          (lecture) => lecture.courseId === assessment.courseId
        );

        if (!assessment.courseId) {

          lectureGroup.append(el("p", {
            className: "as-note",
            text: "Select a course to view its lectures."
          }));

        } else if (!availableLectures.length) {

          lectureGroup.append(el("p", {
            className: "as-note",
            text: "No lectures are available for this course."
          }));

        } else {

          availableLectures.forEach((lecture) => {

            const checkbox = el("input", {
              type: "checkbox",
              name: "lectureIds",
              value: lecture.id
            });

            checkbox.checked =
              assessment.lectureIds.includes(lecture.id);

            lectureGroup.append(el("label", {
              className: "as-check-row"
            }, [
              checkbox,
              document.createTextNode(` ${lecture.title}`)
            ]));

          });

        }

        form.append(lectureGroup);

        form.append(el("p", {
          className: "as-note",
          text: "Simulated AI generation: no real AI provider or external generation service is used."
        }));

      }
      if (["manual", "ai"].includes(assessment.method)) {

        form.append(el("h3", {
          className: "as-subheading",
          text: "Assessment Settings"
        }));

        const settingsGrid = el("div", {
          className: "as-settings-grid"
        });

        settingsGrid.append(

          input("Duration (minutes)", assessment.duration_min ?? 60, {
            name: "duration_min",
            type: "number",
            min: "1",
            step: "1",
            required: true
          }),

          input("Pass marks", assessment.pass_marks ?? 1, {
            name: "pass_marks",
            type: "number",
            min: "0",
            step: "any",
            required: true
          }),

          input("Maximum attempts", assessment.max_attempt ?? 1, {
            name: "max_attempt",
            type: "number",
            min: "1",
            step: "1",
            required: true
          }),

          input("Start date & time", assessment.start_date_time ?? "", {
            name: "start_date_time",
            type: "datetime-local",
            required: true
          })

        );

        form.append(settingsGrid);

        const shuffleGroup = el("fieldset", {
          className: "as-lecture-list"
        });

        shuffleGroup.append(el("legend", {
          text: "Randomization"
        }));

        [
          ["shuffle_question", "Shuffle questions"],
          ["shuffle_option", "Shuffle options"]
        ].forEach(([name, label]) => {

          const checkbox = el("input", {
            type: "checkbox",
            name: name
          });

          checkbox.checked = Boolean(assessment[name]);

          shuffleGroup.append(el("label", {
            className: "as-check-row"
          }, [
            checkbox,
            document.createTextNode(` ${label}`)
          ]));

        });

        form.append(shuffleGroup);

      }

      const total = assessment.questionType === "mixed"
        ? Number(assessment.mcqCount) + Number(assessment.essayCount)
        : Number(assessment.questionCount);
      const totalMarks = assessment.questionType === "mixed"
        ? Number(assessment.mcqCount) * Number(assessment.mcqMarks) +
        Number(assessment.essayCount) * Number(assessment.essayMarks)
        : total * Number(assessment.questionType === "mcq" ? assessment.mcqMarks : assessment.essayMarks);
      form.append(el("p", {
        className: "as-total-line",
        "data-config-total": "true",
        text: `Total questions: ${total} · Total marks: ${totalMarks || 0}${assessment.method === "ai" ? ` · AI maximum: ${api.config.maxAiQuestions}` : ""}`
      }));
      form.append(el("div", { className: "as-actions" }, [
        button(assessment.method === "ai" ? "Generate Questions" : "Build Question Set",
          assessment.method === "ai" ? "generate-questions" : "build-manual",
          assessment.method === "ai" ? "sparkles" : "file-plus-2",
          "btn btn-primary"),
        button("Cancel", "cancel-workflow", "x")
      ]));
    }
    workspaceContent.append(form);
    if (assessment.method === "ai" && assessment.materials.length) renderMaterialChips();
    workspace.hidden = false;
    updateActionVisibility();
    refreshIcons();
    byId("workspaceTitle").focus?.();
  }

  function uploadZone(kind) {
    const isAssessment = kind === "assessment";
    const field = el("div", { className: "as-upload-field" });
    const drop = el("div", {
      className: "as-dropzone",
      role: "button",
      tabindex: "0",
      "data-dropzone": kind,
      "aria-label": isAssessment ? "Choose assessment file" : "Choose lecture material"
    }, [
      icon("upload-cloud"),
      el("strong", { text: isAssessment ? "Drop your assessment here" : "Drop lecture materials here" }),
      el("span", { text: "or" }),
      button("Browse files", `browse-${kind}`, "folder-open")
    ]);
    const fileInput = el("input", {
      className: "as-file-input",
      type: "file",
      accept: (isAssessment ? api.config.supportedAssessmentFormats : api.config.supportedLectureFormats)
        .map((extension) => `.${extension}`).join(","),
      "data-file-input": kind,
      tabindex: "-1",
      "aria-label": isAssessment ? "Assessment file" : "Lecture material file"
    });
    field.append(drop, fileInput);
    if (isAssessment && originalFile) {
      field.append(el("div", { className: "as-file-chip" }, [
        el("span", { text: `${originalFile.name} · ${humanSize(originalFile.size)}` }),
        button("Remove", "remove-assessment-file", "trash-2")
      ]));
    }
    return field;
  }

  function renderMaterialChips() {
    const container = $("[data-material-list]", workspaceContent);
    if (!container) return;
    container.replaceChildren();
    assessment.materials.forEach((material, index) => {
      container.append(el("div", { className: "as-file-chip" }, [
        el("span", { text: `${material.name} · ${humanSize(material.size)}` }),
        el("button", { type: "button", className: "btn btn-secondary", "data-action": "remove-material", "data-index": index },
          [icon("x"), document.createTextNode(" Remove")])
      ]));
    });
  }

  function updateActionVisibility() {
    const actions = byId("workspaceActions");
    actions.hidden = !builderVisible;
    const toolbar = $(".as-question-toolbar", workspace);
    if (toolbar) toolbar.hidden = !builderVisible;
  }

  function showBuilder(questions) {
    assessment.questions = questions;
    builderVisible = true;
    workspaceContent.hidden = true;
    questionList.hidden = false;
    summary.hidden = false;
    renderQuestions();
    renderSummary();
    updateActionVisibility();
    renderMethodControls();
    byId("assessmentSummary").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function renderMethodControls() {
    const toolbar = el("div", { className: "as-question-toolbar" });
    const addSelect = el("select", { className: "form-control", "data-add-type": "true", "aria-label": "Question type to add" });
    addSelect.append(el("option", { value: "mcq", text: "Add MCQ" }));
    addSelect.append(el("option", { value: "essay", text: "Add Essay" }));
    toolbar.append(addSelect, button("Add Question", "add-question", "plus", "btn btn-primary"));
    const old = $(".as-question-toolbar", workspace);
    old?.remove();
    workspaceContent.after(toolbar);
    toolbar.hidden = !builderVisible;
  }

  function getCourseName(courseId) {
    return courses.find((course) => course.id === courseId)?.name || "Not selected";
  }

  function getAssessmentErrors() {
    const errors = [];
    if (!assessment?.title?.trim()) errors.push("Add an assessment title.");
    if (!assessment?.courseId) errors.push("Select a course.");
    if (!assessment?.questions?.length) errors.push("Add at least one question.");
    assessment?.questions?.forEach((question, index) => {
      errors.push(...api.validateQuestion(question, index));
    });
    return errors;
  }

  function renderSummary() {
    if (!assessment) return;
    const questions = assessment.questions || [];
    const mcqCount = questions.filter((question) => question.type === "mcq").length;
    const essayCount = questions.length - mcqCount;
    const totalMarks = questions.reduce((sum, question) => sum + (Number(question.marks) || 0), 0);
    const difficulties = [...new Set(questions.map((question) => question.difficulty).filter(Boolean))].join(", ") || "Not set";
    const errors = getAssessmentErrors();
    const methodName = { upload: "Upload (mock extraction)", manual: "Manual", ai: "AI (simulated)" }[assessment.method];
    summary.replaceChildren(
      el("div", { className: "as-summary-heading" }, [
        el("div", {}, [
          el("h3", { text: assessment.title || "Untitled assessment" }),
          el("p", { text: `${getCourseName(assessment.courseId)} · ${methodName}` })
        ]),
        el("span", {
          className: `as-validation-status ${errors.length ? "invalid" : "valid"}`,
          text: errors.length ? `${errors.length} item(s) need attention` : "Ready to publish"
        })
      ]),
      el("div", { className: "as-summary-stats" }, [
        el("span", { text: `Questions: ${questions.length}` }),
        el("span", { text: `MCQ: ${mcqCount}` }),
        el("span", { text: `Essay: ${essayCount}` }),
        el("span", { text: `Total marks: ${totalMarks}` }),
        el("span", { text: `Difficulty: ${difficulties}` })
      ])
    );
    const metadata = el("div", { className: "as-field-grid as-summary-fields" });
    const titleInput = el("input", {
      className: "form-control",
      value: assessment.title,
      required: true,
      "data-assessment-field": "title"
    });
    metadata.append(labelField("Assessment title", titleInput));
    const courseSelect = el("select", {
      className: "form-control",
      "data-assessment-field": "courseId",
      required: true
    });
    fillCourseOptions(courseSelect);
    courseSelect.value = assessment.courseId;
    metadata.append(labelField("Course", courseSelect));
    summary.insertBefore(metadata, summary.children[1]);
    if (errors.length) summary.append(el("ul", { className: "as-validation-list" },
      errors.slice(0, 5).map((error) => el("li", { text: error }))));
    const hasEssay = assessment.questions.some((question) => question.type === "essay");
    if (hasEssay) {
      const gradingSelect = el("select", {
        className: "form-control",
        "data-assessment-field": "gradingMethod"
      }, [
        el("option", {
          value: "manual",
          text: "Manual Grading"
        }),
        el("option", {
          value: "ai",
          text: "AI Grading"
        })
      ]);

      gradingSelect.value =
        assessment.gradingMethod || "manual";

      summary.append(
        labelField("Essay Grading Method", gradingSelect)
      );
      summary.append(el("label", { className: "as-check-row as-rubric-toggle" }, [
        el("input", { type: "checkbox", "data-assessment-field": "showRubricToStudents", checked: assessment.showRubricToStudents }),
        document.createTextNode(" Show rubric to students before submission")
      ]));
    } else {
      assessment.showRubricToStudents = false;
    }
  }


  function questionInput(question, field, label, value, attrs = {}) {

    const { multiline, math, ...controlAttrs } = attrs;

    const controlAttrsForField = {
      "data-question-field": field,
      "data-question-id": question.id
    };

    const control = math
      ? window.eduMathInput.createField(value, {
        ...controlAttrsForField,
        "aria-label": label,
        "aria-multiline": String(Boolean(multiline)),
        ...(multiline
          ? { "data-rows": String(controlAttrs.rows || 3) }
          : {})
      })
      : multiline
        ? el("textarea", {
          className: "form-control",
          ...controlAttrsForField,
          rows: controlAttrs.rows || 3
        })
        : el("input", {
          className: "form-control",
          ...controlAttrsForField,
          value,
          ...controlAttrs
        });

    // Preserve existing textarea values after re-rendering.
    if (!math && multiline) {
      control.value = value ?? "";
    }

    const fieldControl = math
      ? el("div", { className: "edu-math-input" }, [
        control,
        window.eduMathInput.createButton(control, label)
      ])
      : control;

    const fieldElement = labelField(label, fieldControl);

    if (field.startsWith("rubric.")) {
      fieldElement.dataset.rubricField = field.split(".").pop();
    }

    return fieldElement;
  }


  /* =========================================
     QUESTION IMAGE UPLOAD
  ========================================= */

  function renderQuestionImage(question) {

    const wrapper = el("div", {
      className: "as-question-image-field"
    });

    const heading = el("span", {
      className: "as-field-label",
      text: "Question image (optional)"
    });

    const fileInput = el("input", {
      type: "file",
      accept: "image/jpeg,image/png,image/webp",
      className: "as-question-image-input"
    });

    fileInput.hidden = true;

    const preview = el("div", {
      className: "as-question-image-preview"
    });

    const uploadButton = el("button", {
      type: "button",
      className: "as-question-image-upload"
    });

    const removeButton = el("button", {
      type: "button",
      className: "btn btn-secondary as-remove-image"
    }, [
      icon("trash-2"),
      document.createTextNode(" Remove image")
    ]);

    const error = el("p", {
      className: "as-question-image-error",
      role: "alert"
    });

    error.hidden = true;

    let uploadVersion = 0;

    function showImageError(message = "") {

      error.textContent = message;
      error.hidden = !message;

    }

    function updatePreview() {

      preview.replaceChildren();
      uploadButton.replaceChildren();

      if (question.image) {

        const image = el("img", {
          src: question.image,
          alt: "Question image"
        });

        preview.append(image);

        uploadButton.classList.add("has-image");

        uploadButton.append(
          icon("image-plus"),
          el("strong", {
            text: "Change image"
          })
        );

      } else {

        uploadButton.classList.remove("has-image");

        uploadButton.append(

          icon("image-plus"),

          el("strong", {
            text: "Add Question Image"
          }),

          el("small", {
            text: "JPG, PNG or WEBP · Max 1 MB"
          })

        );

      }

      preview.hidden = !question.image;

      removeButton.hidden = !question.image;

      refreshIcons();

    }

    uploadButton.addEventListener("click", () => {

      if (!ensureEditable()) return;

      fileInput.click();

    });

    fileInput.addEventListener("change", () => {

      const file = fileInput.files[0];

      fileInput.value = "";

      if (!file || !ensureEditable()) return;

      const version = ++uploadVersion;

      showImageError();

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];

      if (!allowedTypes.includes(file.type)) {

        showImageError(
          "Please select a JPG, PNG or WEBP image."
        );

        return;

      }

      if (file.size > 1024 * 1024) {

        showImageError(
          "Image size must not exceed 1 MB."
        );

        return;

      }

      const reader = new FileReader();

      uploadButton.disabled = true;

      reader.onload = () => {

        if (version !== uploadVersion) return;

        const imageCheck = new Image();

        imageCheck.onload = () => {

          if (version !== uploadVersion) return;

          question.image = String(reader.result);

          uploadButton.disabled = false;

          updatePreview();

        };

        imageCheck.onerror = () => {

          if (version !== uploadVersion) return;

          uploadButton.disabled = false;

          showImageError(
            "This image could not be opened."
          );

        };

        imageCheck.src = String(reader.result);

      };

      reader.onerror = () => {

        if (version !== uploadVersion) return;

        uploadButton.disabled = false;

        showImageError(
          "Unable to read the selected image."
        );

      };

      reader.readAsDataURL(file);

    });

    removeButton.addEventListener("click", () => {

      if (!ensureEditable()) return;

      uploadVersion++;

      question.image = "";

      fileInput.value = "";

      uploadButton.disabled = false;

      showImageError();

      updatePreview();

    });

    const actions = el("div", {
      className: "as-question-image-actions"
    });

    actions.append(
      uploadButton,
      removeButton
    );

    wrapper.append(
      heading,
      fileInput,
      preview,
      actions,
      error
    );

    updatePreview();

    return wrapper;

  }



  function renderQuestions() {
    questionList.replaceChildren();
    assessment.questions.forEach((question, index) => {
      const details = el("details", { className: "as-question-card", "data-question-card": question.id });
      details.open = expandedQuestions.has(question.id) || index === 0;
      details.addEventListener("toggle", () => {
        if (details.open) expandedQuestions.add(question.id);
        else expandedQuestions.delete(question.id);
      });
      const prompt = el("span", { className: "as-question-prompt" });
      window.eduMathInput.renderInline(prompt, question.text || "Untitled question");
      const dragHandle = el("span", {
        className: "as-drag-handle",
        draggable: "true",
        title: "Drag to reorder question",
        "aria-label": "Drag to reorder question"
      }, [
        el("i", {
          "data-lucide": "grip-vertical"
        })
      ]);

      dragHandle.draggable = true;

      dragHandle.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
      });

      dragHandle.addEventListener("dragstart", (event) => {

        draggedQuestionId = question.id;

        event.dataTransfer.effectAllowed = "move";

        event.dataTransfer.setData(
          "application/x-assessment-question",
          question.id
        );

        details.classList.add("as-dragging");

      });

      dragHandle.addEventListener("dragend", () => {

        draggedQuestionId = null;

        questionList
          .querySelectorAll(".as-question-card")
          .forEach((card) => {
            card.classList.remove(
              "as-dragging",
              "as-drag-over"
            );
          });

      });

      details.addEventListener("dragover", (event) => {

        if (
          !draggedQuestionId ||
          draggedQuestionId === question.id
        ) return;

        event.preventDefault();

        event.dataTransfer.dropEffect = "move";

        details.classList.add("as-drag-over");

      }, true);

      details.addEventListener("dragleave", (event) => {

        if (!details.contains(event.relatedTarget)) {
          details.classList.remove("as-drag-over");
        }

      });

      details.addEventListener("drop", (event) => {

        if (!draggedQuestionId) return;

        event.preventDefault();
        event.stopPropagation();

        const sourceId = draggedQuestionId;

        draggedQuestionId = null;

        questionList
          .querySelectorAll(".as-question-card")
          .forEach((card) => {
            card.classList.remove(
              "as-dragging",
              "as-drag-over"
            );
          });

        moveQuestion(sourceId, index);

      }, true);
      const summaryRow = el("summary", { className: "as-question-summary" }, [
        dragHandle,
        el("span", { className: "as-question-number", text: `Question ${index + 1}` }),
        el("span", { className: "as-question-type", text: question.type.toUpperCase() }),
        prompt,
        el("span", { className: "as-question-marks", text: `${Number(question.marks) || 0} marks` })
      ]);
      details.append(summaryRow);
      const reorderControls = el("div", {
        className: "as-reorder-controls"
      });

      [
        [-1, "arrow-up", "Move up"],
        [1, "arrow-down", "Move down"]
      ].forEach(([direction, icon, label]) => {

        const targetIndex = index + direction;

        const control = el("button", {
          type: "button",
          className: "as-reorder-btn",
          title: label,
          "aria-label": `${label} question ${index + 1}`
        }, [
          el("i", {
            "data-lucide": icon
          })
        ]);

        control.disabled =
          targetIndex < 0 ||
          targetIndex >= assessment.questions.length;

        control.addEventListener("click", (event) => {

          event.preventDefault();
          event.stopPropagation();

          moveQuestion(question.id, targetIndex);

        });

        reorderControls.append(control);

      });

      details.append(reorderControls);
      const actions = el("div", { className: "as-question-actions", "data-no-toggle": "true" });
      actions.append(button("Duplicate", "duplicate-question", "copy"));
      if (question.origin === "ai") actions.append(button("Regenerate", "regenerate-question", "refresh-cw"));
      actions.append(button("Delete", "delete-question", "trash-2"));
      actions.querySelectorAll("[data-action]").forEach((control) => {
        control.dataset.questionId = question.id;
      });
      details.append(actions);
      const body = el("div", { className: "as-question-body" });
      body.append(questionInput(question, "text", "Question text", question.text, {
        multiline: true, rows: 3, required: true, math: true
      }));

      body.append(renderQuestionImage(question));
      const common = el("div", { className: "as-field-grid" }, [
        questionInput(question, "topic", "Topic", question.topic),
        select("Difficulty", question.difficulty, [["Easy", "Easy"], ["Medium", "Medium"], ["Hard", "Hard"]], {
          "data-question-field": "difficulty", "data-question-id": question.id
        }),
        questionInput(question, "marks", "Question marks", question.marks, {
          type: "number", min: "1", step: "1"
        })
      ]);
      body.append(common);
      if (question.needsReview) body.append(el("p", {
        className: "as-review-flag",
        text: "Teacher review required: this is mock sample content and may be missing answers, marks, model answers, or rubric details."
      }));

      if (question.type === "mcq") {
        body.append(el("h4", { className: "as-subheading", text: "Answer options — choose the correct answer" }));
        question.options.forEach((option, optionIndex) => {
          const optionText = window.eduMathInput.createField(option.text, {
            "data-option-field": "text",
            "data-question-id": question.id,
            "data-option-id": option.id,
            "aria-label": `Question ${index + 1}, option ${optionIndex + 1}`,
            "aria-multiline": "false"
          });
          const optionEditor = el("div", { className: "edu-math-input" }, [
            optionText,
            window.eduMathInput.createButton(optionText, `Question ${index + 1}, option ${optionIndex + 1}`)
          ]);
          const correct = el("input", {
            type: "radio",
            name: `correct-${question.id}`,
            value: option.id,
            checked: question.options[question.correctIndex]?.id === option.id,
            "data-correct-option": "true",
            "data-question-id": question.id
          });
          const optionRow = el("div", { className: "as-option-row" }, [
            el("label", { className: "as-correct-choice", "aria-label": `Mark option ${optionIndex + 1} correct` }, [correct]),
            optionEditor,
            el("span", { className: "as-option-letter", text: String.fromCharCode(65 + optionIndex) })
          ]);
          if (question.options.length > 2) optionRow.append(
            el("button", { type: "button", className: "btn btn-secondary", "data-action": "remove-option", "data-question-id": question.id, "data-option-id": option.id, "aria-label": `Remove option ${optionIndex + 1}` }, icon("x"))
          );
          body.append(optionRow);
        });
        const addOptionButton = button("Add option", "add-option", "plus");
        addOptionButton.dataset.questionId = question.id;
        body.append(addOptionButton);
        body.append(questionInput(question, "explanation", "Optional answer explanation (teacher only)", question.explanation, {
          multiline: true, rows: 2, math: true
        }));
      } else {
        body.append(questionInput(question, "modelAnswer", "Expected / model answer (teacher only)", question.modelAnswer, {
          multiline: true, rows: 3, math: true
        }));
        body.append(el("div", { className: "as-rubric-heading" }, [
          el("h4", { className: "as-subheading", text: "Grading rubric" }),
          el("span", {
            className: `as-rubric-total ${rubricTotal(question) === Number(question.marks) ? "valid" : "invalid"}`,
            text: `Rubric total: ${rubricTotal(question)} / ${Number(question.marks) || 0} marks`
          })
        ]));
        question.rubric.forEach((criterion, criterionIndex) => {
          const rubric = el("fieldset", { className: "as-rubric-criterion" });
          rubric.append(el("legend", { text: `Criterion ${criterionIndex + 1}` }));
          const grid = el("div", { className: "as-rubric-grid" });
          ["name", "marks", "evaluates", "keyPoints", "fullCredit", "partialCredit", "noCredit"].forEach((field) => {
            const labels = {
              name: "Criterion name",
              evaluates: "What it evaluates",
              marks: "Maximum marks",
              keyPoints: "Expected key points (one per line)",
              fullCredit: "Full credit description",
              partialCredit: "Partial credit description",
              noCredit: "No credit description"
            };
            const isText = !["name", "marks"].includes(field);
            grid.append(questionInput(question, `rubric.${criterion.id}.${field}`, labels[field],
              criterion[field], isText ? { multiline: true, rows: field === "keyPoints" ? 3 : 2 } : {
                ...(field === "marks" ? { type: "number", min: "1", step: "1" } : {}),
                value: criterion[field]
              }));
          });
          rubric.append(grid);
          if (question.rubric.length > 1) {
            const removeCriterionButton = button("Remove criterion", "remove-criterion", "trash-2");
            removeCriterionButton.dataset.questionId = question.id;
            rubric.append(removeCriterionButton);
          }
          body.append(rubric);
        });
        const addCriterionButton = button("Add rubric criterion", "add-criterion", "plus");
        addCriterionButton.dataset.questionId = question.id;
        body.append(addCriterionButton);
      }
      details.append(body);
      questionList.append(details);
    });
    refreshIcons();
  }

  function rubricTotal(question) {
    return (question.rubric || []).reduce((total, criterion) => total + (Number(criterion.marks) || 0), 0);
  }

  function updateQuestion(questionId, field, value) {
    const question = assessment.questions.find((item) => item.id === questionId);
    if (!question) return;
    if (field.startsWith("rubric.")) {
      const [, criterionId, key] = field.split(".");
      const criterion = question.rubric.find((item) => item.id === criterionId);
      if (criterion) criterion[key] = key === "marks" ? Number(value) : value;
    } else if (field === "marks") question.marks = Number(value);
    else question[field] = value;
    updateQuestionSummary(questionId);
    renderSummary();
  }

  function updateQuestionSummary(questionId) {
    const question = assessment.questions.find((item) => item.id === questionId);
    const card = $(`[data-question-card="${CSS.escape(questionId)}"]`);
    if (!question || !card) return;
    const prompt = $(".as-question-prompt", card);
    const marks = $(".as-question-marks", card);
    if (prompt) {
      prompt.replaceChildren();
      window.eduMathInput.renderInline(prompt, question.text || "Untitled question");
    }
    if (marks) marks.textContent = `${Number(question.marks) || 0} marks`;
    const rubricStatus = $(".as-rubric-total", card);
    if (rubricStatus) {
      rubricStatus.textContent = `Rubric total: ${rubricTotal(question)} / ${Number(question.marks) || 0} marks`;
      const balanced = Math.abs(rubricTotal(question) - Number(question.marks)) <= 0.001;
      rubricStatus.classList.toggle("valid", balanced);
      rubricStatus.classList.toggle("invalid", !balanced);
    }
  }

  function validateAndShow() {
    const errors = getAssessmentErrors();
    renderSummary();
    if (errors.length) {
      setFeedback(`Please fix the following before publishing:\n${errors.join("\n")}`, "error");
      summary.scrollIntoView({ block: "center", behavior: "smooth" });
      return false;
    }
    return true;
  }

  function renderSavedAssessments(items) {
    const statusFilter = byId("savedStatusFilter").value;
    const methodFilter = byId("savedMethodFilter").value;
    const query = searchTerm.trim().toLowerCase();
    const filtered = items.filter((item) => {
      const courseName = getCourseName(item.courseId);
      return (statusFilter === "all" || item.status === statusFilter) &&
        (methodFilter === "all" || item.method === methodFilter) &&
        (!query || `${item.title} ${courseName}`.toLowerCase().includes(query));
    });
    savedList.replaceChildren();
    if (!filtered.length) {
      savedList.append(el("div", { className: "as-empty-state" }, [
        icon("clipboard-list"),
        el("h3", { text: items.length ? "No matching assessments" : "No assessments yet" }),
        el("p", { text: items.length ? "Try changing the search or filters." : "Create your first assessment to get started." })
      ]));
      refreshIcons();
      return;
    }
    const grid = el("div", { className: "as-saved-grid" });
    filtered.forEach((item) => {
      const totalMarks = (item.questions || []).reduce((sum, question) => sum + (Number(question.marks) || 0), 0);
      const card = el("article", { className: "as-saved-card" }, [
        el("div", { className: "as-saved-card-heading" }, [
          el("h3", { text: item.title || "Untitled assessment" }),
          el("span", { className: `as-status-badge ${item.status}`, text: item.status })
        ]),
        el("p", { text: `${getCourseName(item.courseId)} · ${item.method === "ai" ? "AI (simulated)" : item.method}` }),
        el("p", { text: `${item.questions?.length || 0} questions · ${totalMarks} marks` }),
        el("small", { text: `Updated ${new Date(item.updatedAt).toLocaleString()}` })
      ]);
      const actions = el("div", { className: "as-saved-actions" });
      if (item.status === "draft") actions.append(
        button("Edit Draft", "edit-saved", "file-pen-line")
      );
      actions.append(
        button("Preview", "preview-saved", "eye"),
        button("Duplicate", "duplicate-saved", "copy"),
        button("Delete", "delete-saved", "trash-2")
      );
      if (item.status === "draft") actions.append(
        button("Publish Draft", "publish-saved", "send", "btn btn-primary")
      );
      [...actions.querySelectorAll("[data-action]")].forEach((control) => {
        control.dataset.assessmentId = item.id;
      });

      /* Teacher Assessment Submissions */

      if (item.status === "published") {

        const submissionsButton = el("button", {

          type: "button",

          className: "btn btn-primary tg-view-btn",

          text: item.gradingMethod === "ai"
            ? "View Results"
            : "View Submissions"

        });

        submissionsButton.prepend(
          icon("users")
        );

        submissionsButton.addEventListener(
          "click",
          () => {

            window.eduTeacherGrading.open(item.id);

          }
        );

        actions.append(submissionsButton);

      }

      card.append(actions);

      grid.append(card);

    });
    savedList.append(grid);
    refreshIcons();
  }

  async function loadSaved() {
    try {
      const result = await api.getSavedAssessments();
      renderSavedAssessments(result.data);
    } catch (error) {
      setFeedback(error.message, "error");
    }
  }

  function makePreview(item) {
    const previewQuestions = item.questions || [];
    const hasEssay = previewQuestions.some((question) => question.type === "essay");
    const preview = el("div", { className: "as-student-preview" }, [
      el("h3", { text: item.title || "Untitled assessment" }),
      el("p", { text: `${getCourseName(item.courseId)} · ${previewQuestions.length} questions` })
    ]);
    previewQuestions.forEach((question, index) => {
      const block = el("section", { className: "as-preview-question" }, [
        el("h4", { text: `Question ${index + 1} · ${Number(question.marks) || 0} marks` })
      ]);
      const questionText = el("p");
      window.eduMathInput.renderInline(questionText, question.text || "Question text not provided.");
      block.append(questionText);

      if (question.image) {

        const questionImage = el("img", {
          className: "as-preview-question-image",
          src: question.image,
          alt: "Question image",
          loading: "lazy"
        });

        block.append(questionImage);

      }
      if (question.type === "mcq") {
        const options = el("ol", { type: "A" });
        question.options.filter((option) => option.text?.trim()).forEach((option) => {
          const optionElement = el("li");
          window.eduMathInput.renderInline(optionElement, option.text);
          options.append(optionElement);
        });
        block.append(options);
      } else {
        block.append(el("div", { className: "as-answer-space", text: "Write your answer here." }));
        if (item.showRubricToStudents && hasEssay) {
          const visibleRubric = el("ul", { className: "as-preview-rubric", "aria-label": "Grading criteria" });
          (question.rubric || []).forEach((criterion) => {
            visibleRubric.append(el("li", {
              text: `Criterion ${visibleRubric.childElementCount + 1} (${Number(criterion.marks) || 0} marks)`
            }));
          });
          if (question.rubric?.length) block.append(visibleRubric);
        }
      }
      preview.append(block);
    });
    previewContent.replaceChildren(preview);
    if (typeof previewDialog.showModal === "function") previewDialog.showModal();
    else previewDialog.setAttribute("open", "");
    refreshIcons();
    $("button[data-action='close-preview']", previewDialog)?.focus();
  }

  async function saveDraft() {
    if (!assessment || saving) return;
    captureCurrentForm();
    saving = true;
    try {
      const saved = await api.saveDraft(assessment);
      assessment = saved.data;
      setFeedback("Draft saved in this browser (mock API).", "success");
      await loadSaved();
    } catch (error) {
      setFeedback(error.message, "error");
    } finally {
      saving = false;
    }
  }

  function captureCurrentForm() {
    const form = $("[data-config-form]", workspaceContent);
    if (form) captureForm(form);
    if (assessment && !assessment.id) assessment.status = "draft";
  }

  async function doPublish(item = assessment) {
    if (!item || saving) return;
    if (item === assessment) captureCurrentForm();
    const errors = api.validatePublish(item);
    if (errors.length) {
      setFeedback(`Cannot publish yet:\n${errors.join("\n")}`, "error");
      if (item === assessment && builderVisible) renderSummary();
      return;
    }
    if (!window.confirm("Publish this assessment? This is a simulation and will not deliver it to students.")) return;
    saving = true;
    try {
      const result = await api.publishAssessment(item);
      setFeedback("Published in mock mode only. No students received this assessment.", "success");
      if (item === assessment) {
        assessment = result.data;
        workspace.hidden = true;
        byId("assessmentCreation").hidden = false;
        assessment = null;
      }
      await loadSaved();
    } catch (error) {
      setFeedback(error.message, "error");
    } finally {
      saving = false;
    }
  }

  function resetWorkspace() {
    workspace.hidden = true;
    byId("assessmentCreation").hidden = false;
    workspaceContent.replaceChildren();
    workspaceContent.hidden = false;
    questionList.replaceChildren();
    questionList.hidden = true;
    $(".as-question-toolbar", workspace)?.remove();
    summary.hidden = true;
    summary.replaceChildren();
    assessment = null;
    originalFile = null;
    builderVisible = false;
    expandedQuestions.clear();
    setFeedback("");
    updateActionVisibility();
  }

  function hasUnsavedWork() {
    if (!assessment) return false;
    const defaults = defaultAssessment(assessment.method);
    const configurationChanged = assessment.questionType !== defaults.questionType ||
      assessment.questionCount !== defaults.questionCount ||
      assessment.difficulty !== defaults.difficulty ||
      assessment.mcqMarks !== defaults.mcqMarks ||
      assessment.essayMarks !== defaults.essayMarks ||
      (assessment.questionType === "mixed" &&
        (assessment.mcqCount !== defaults.mcqCount || assessment.essayCount !== defaults.essayCount));
    return Boolean(
      assessment.title.trim() ||
      assessment.courseId ||
      originalFile ||
      assessment.questions.length ||
      assessment.pastedText.trim() ||
      assessment.instructions.trim() ||
      assessment.lectureIds.length ||
      assessment.materials.length ||
      assessment.showRubricToStudents ||
      configurationChanged
    );
  }

  function confirmDiscard() {
    captureCurrentForm();
    if (!hasUnsavedWork()) {
      resetWorkspace();
      return true;
    }
    if (!window.confirm("Discard the current unsaved assessment edits? Saved drafts will remain available.")) return false;
    resetWorkspace();
    return true;
  }

  async function selectFile(file, kind) {
    if (!file) return;
    if (kind === "assessment" && originalFile &&
      originalFile.name !== file.name &&
      !window.confirm("Replace the currently selected assessment file?")) return;
    const allowed = kind === "assessment"
      ? api.config.supportedAssessmentFormats
      : api.config.supportedLectureFormats;
    const extension = file.name.split(".").pop().toLowerCase();
    if (!allowed.includes(extension)) {
      setFeedback(`Unsupported file type. Supported formats: ${allowed.join(", ").toUpperCase()}.`, "error");
      return;
    }
    if (!file.size) {
      setFeedback("The selected file is empty. Choose a non-empty file.", "error");
      return;
    }
    setFeedback("Uploading file metadata…", "info");
    try {
      if (kind === "assessment") {
        originalFile = file;
        renderMethodForm();
        setFeedback(`${file.name} selected (${humanSize(file.size)}). File contents are not stored.`, "success");
      } else {
        const result = await api.uploadLectureMaterial({ name: file.name, size: file.size }, assessment.courseId);
        assessment.materials.push(result.data);
        renderMaterialChips();
        setFeedback(`${file.name} added as a lecture source. Upload is simulated.`, "success");
      }
    } catch (error) {
      setFeedback(error.message, "error");
    }
  }

  async function handleClick(event) {
    const control = event.target.closest("[data-action], [data-method]");
    if (!control) return;
    if (control.dataset.method) {
      const radio = control.querySelector('input[type="radio"]');
      if (radio) {
        if (assessment && assessment.method !== radio.value && !confirmDiscard()) {
          event.preventDefault();
          return;
        }
        byId("assessmentContinue").disabled = false;
      }
      return;
    }
    const action = control.dataset.action;
    if (control.dataset.noToggle) return;
    if (action?.startsWith("browse-")) {
      $(`[data-file-input="${action.replace("browse-", "")}"]`, workspaceContent)?.click();
      return;
    }
    if (action === "continue") {
      const selected = $("input[name='assessmentMethod']:checked");
      if (!selected) return;
      if (assessment && assessment.method !== selected.value) {
        if (!confirmDiscard()) return;
      }
      if (!assessment) assessment = defaultAssessment(selected.value);
      workspace.hidden = false;
      renderMethodForm();
      return;
    }
    if (action === "cancel-workflow") {
      confirmDiscard();
      return;
    }
    if (action === "back-to-methods") {
      if (builderVisible) {
        captureCurrentForm();
        builderVisible = false;
        workspaceContent.hidden = false;
        questionList.hidden = true;
        summary.hidden = true;
        updateActionVisibility();
        if (!$("[data-config-form]", workspaceContent)) renderMethodForm();
        return;
      }
      workspace.hidden = true;
      byId("assessmentCreation").hidden = false;
      setFeedback("Your entries are kept while you choose a creation method.", "info");
      return;
    }
    if (action === "extract-questions") {
      captureCurrentForm();
      if (!assessment.title.trim() || !assessment.courseId) {
        setFeedback("Enter an assessment title and select a course first.", "error");
        return;
      }
      if (assessment.questions.length) {
        showBuilder(assessment.questions);
        setFeedback("Your existing question edits have been preserved.", "success");
        return;
      }
      if (!originalFile) {
        setFeedback("Choose a PDF or DOCX assessment file first.", "error");
        return;
      }
      control.disabled = true;
      setFeedback("Creating mock editable sample questions…", "info");
      try {
        const result = await api.extractAssessmentQuestions({
          name: originalFile.name, size: originalFile.size
        }, assessment);
        assessment.questions = result.data.questions;
        showBuilder(result.data.questions);
        setFeedback(result.data.message, "success");
      } catch (error) {
        setFeedback(error.message, "error");
      } finally {
        control.disabled = false;
      }
      return;
    }
    if (action === "build-manual") {
      captureCurrentForm();
      const count = assessment.questionType === "mixed"
        ? Number(assessment.mcqCount) + Number(assessment.essayCount)
        : Number(assessment.questionCount);
      const countsValid = assessment.questionType === "mixed"
        ? Number.isInteger(Number(assessment.mcqCount)) && Number(assessment.mcqCount) >= 0 &&
        Number.isInteger(Number(assessment.essayCount)) && Number(assessment.essayCount) >= 0 &&
        (Number(assessment.mcqCount) + Number(assessment.essayCount) > 0)
        : Number.isInteger(Number(assessment.questionCount)) && Number(assessment.questionCount) >= 1;
      const marksValid = Number(assessment.mcqMarks) > 0 && Number(assessment.essayMarks) > 0;
      if (!assessment.title.trim() || !assessment.courseId || !countsValid || !marksValid) {
        setFeedback("Enter a title, select a course, and configure at least one question.", "error");
        return;
      }

      const existingQuestions = assessment.questions;

      const requiredCounts = {
        mcq: assessment.questionType === "mixed"
          ? Number(assessment.mcqCount)
          : assessment.questionType === "mcq"
            ? count : 0,

        essay: assessment.questionType === "mixed"
          ? Number(assessment.essayCount)
          : assessment.questionType === "essay"
            ? count : 0
      };

      const updatedQuestions = [];

      const usedCounts = {
        mcq: 0,
        essay: 0
      };

      /* Preserve existing questions */

      existingQuestions.forEach(question => {
        const type = question.type;

        if (usedCounts[type] < requiredCounts[type]) {
          updatedQuestions.push(question);
          usedCounts[type]++;
        }
      });

      /* Add newly requested questions */

      ["mcq", "essay"].forEach(type => {
        while (usedCounts[type] < requiredCounts[type]) {
          updatedQuestions.push(questionTemplate(type));
          usedCounts[type]++;
        }
      });

      /* Confirm before removing questions */

      const removedQuestions = existingQuestions.filter(
        question => !updatedQuestions.includes(question)
      );

      if (removedQuestions.length > 0) {
        const confirmed = window.confirm(
          `This change will remove ${removedQuestions.length} existing question(s). Continue?`
        );

        if (!confirmed) return;
      }

      assessment.questions = updatedQuestions;

      showBuilder(assessment.questions);
      setFeedback("Blank editable question cards are ready.", "success");
      return;
    }
    if (action === "generate-questions") {
      captureCurrentForm();
      const total = assessment.questionType === "mixed"
        ? Number(assessment.mcqCount) + Number(assessment.essayCount)
        : Number(assessment.questionCount);
      if (!assessment.title.trim() || !assessment.courseId) {
        setFeedback("Enter a title and select a course.", "error");
        return;
      }
      if (total < 1 || total > api.config.maxAiQuestions) {
        setFeedback(`Simulated AI generation supports 1–${api.config.maxAiQuestions} questions total. Add remaining questions manually after generation.`, "error");
        return;
      }
      const configValid = assessment.questionType === "mixed"
        ? Number.isInteger(Number(assessment.mcqCount)) && Number(assessment.mcqCount) >= 0 &&
        Number.isInteger(Number(assessment.essayCount)) && Number(assessment.essayCount) >= 0
        : Number.isInteger(Number(assessment.questionCount)) && Number(assessment.questionCount) >= 1;
      if (!configValid || Number(assessment.mcqMarks) <= 0 || Number(assessment.essayMarks) <= 0) {
        setFeedback("Question counts must be whole non-negative numbers and marks must be positive.", "error");
        return;
      }
      if (assessment.questions.length) {
        showBuilder(assessment.questions);
        setFeedback("Your existing question edits have been preserved.", "success");
        return;
      }
      const sourceMaterials = lectures.filter(
        (lecture) =>
          lecture.courseId === assessment.courseId &&
          assessment.lectureIds.includes(lecture.id)
      );

      if (!sourceMaterials.length) {
        setFeedback(
          "Select at least one lecture from your course.",
          "error"
        );
        return;
      }
      control.disabled = true;
      setFeedback("Generating simulated questions… Please review all generated content.", "info");
      try {
        const result = await api.generateAssessmentQuestions(assessment, sourceMaterials);
        showBuilder(result.data.questions);
        setFeedback(result.data.message, "success");
      } catch (error) {
        setFeedback(error.message, "error");
      } finally {
        control.disabled = false;
      }
      return;
    }
    if (action === "remove-assessment-file") {
      if (window.confirm("Remove the selected assessment file?")) {
        originalFile = null;
        renderMethodForm();
        setFeedback("Selected file removed.", "info");
      }
      return;
    }
    if (action === "remove-material") {
      const index = Number(control.dataset.index);
      if (window.confirm("Remove this lecture source from the current assessment?")) {
        assessment.materials.splice(index, 1);
        renderMaterialChips();
      }
      return;
    }
    if (action === "add-question") {
      if (!ensureEditable()) return;
      const type = $("[data-add-type]", workspace).value;
      const question = questionTemplate(type);
      assessment.questions.push(question);
      expandedQuestions.add(question.id);
      renderQuestions();
      renderSummary();
      return;
    }
    const questionId = control.dataset.questionId;
    if (action === "duplicate-question") {
      if (!ensureEditable()) return;
      const source = assessment.questions.find((item) => item.id === questionId);
      if (!source) return;
      const duplicate = JSON.parse(JSON.stringify(source));
      duplicate.id = localId("question");
      duplicate.origin = "manual";
      duplicate.needsReview = false;
      duplicate.options = duplicate.options.map((option) => ({
        ...option, id: localId("option")
      }));
      duplicate.rubric = duplicate.rubric.map((criterion) => ({
        ...criterion, id: localId("criterion")
      }));
      assessment.questions.splice(assessment.questions.indexOf(source) + 1, 0, duplicate);
      expandedQuestions.add(duplicate.id);
      renderQuestions();
      renderSummary();
      return;
    }
    if (action === "delete-question") {
      if (!ensureEditable()) return;
      if (!window.confirm("Delete this question and its current edits?")) return;
      assessment.questions = assessment.questions.filter((item) => item.id !== questionId);
      expandedQuestions.delete(questionId);
      renderQuestions();
      renderSummary();
      return;
    }
    if (action === "regenerate-question") {
      if (!ensureEditable()) return;
      const source = assessment.questions.find((item) => item.id === questionId);
      if (!source) return;
      if (!window.confirm("Replace this question and discard its current edits?")) return;
      const lectureResult =
        await api.getAvailableLectures(assessment.courseId);

      const sources = lectureResult.data.filter(
        (lecture) =>
          lecture.courseId === assessment.courseId &&
          assessment.lectureIds.includes(lecture.id)
      );
      control.disabled = true;
      try {
        const result = await api.regenerateQuestion(source, assessment, sources);

        assessment.questions[assessment.questions.indexOf(source)] = {
          ...result.data,
          id: source.id,
          marks: source.marks,
          image: source.image || ""
        };
        renderQuestions();
        renderSummary();
        setFeedback("Question replaced with simulated content.", "success");
      } catch (error) {
        setFeedback(error.message, "error");
      } finally {
        control.disabled = false;
      }
      return;
    }
    if (action === "add-option") {
      const question = assessment.questions.find((item) => item.id === questionId);
      if (!question) return;
      question.options.push({ id: localId("option"), text: "" });
      renderQuestions();
      return;
    }
    if (action === "remove-option") {
      const question = assessment.questions.find((item) => item.id === questionId);
      if (!question || question.options.length <= 2) return;
      const optionIndex = question.options.findIndex((option) => option.id === control.dataset.optionId);
      if (optionIndex < 0) return;
      if (question.options[optionIndex].text &&
        !window.confirm("Remove this answer option and its current text?")) return;
      question.options.splice(optionIndex, 1);
      if (question.correctIndex === optionIndex) question.correctIndex = null;
      else if (question.correctIndex > optionIndex) question.correctIndex--;
      renderQuestions();
      renderSummary();
      return;
    }
    if (action === "add-criterion") {
      const question = assessment.questions.find((item) => item.id === questionId);
      if (!question) return;
      question.rubric.push({
        id: localId("criterion"),
        name: "", evaluates: "", marks: 1, keyPoints: "",
        fullCredit: "", partialCredit: "", noCredit: ""
      });
      renderQuestions();
      renderSummary();
      return;
    }
    if (action === "remove-criterion") {
      const question = assessment.questions.find((item) => item.id === questionId);
      if (!question || question.rubric.length <= 1) return;
      const rubric = control.closest(".as-rubric-criterion");
      if (!window.confirm("Remove this rubric criterion?")) return;
      const index = Array.from(rubric.parentElement.querySelectorAll(".as-rubric-criterion")).indexOf(rubric);
      question.rubric.splice(index, 1);
      renderQuestions();
      renderSummary();
      return;
    }
    if (action === "save-draft") {
      await saveDraft();
      return;
    }
    if (action === "preview") {
      captureCurrentForm();
      makePreview(assessment);
      return;
    }
    if (action === "publish") {
      await doPublish();
      return;
    }
    if (action === "close-preview") {
      previewDialog.close?.();
      return;
    }
    if (action === "refresh-saved") {
      await loadSaved();
      return;
    }
    if (action === "edit-saved") {
      try {
        const result = await api.getAssessmentById(control.dataset.assessmentId);
        assessment = result.data;
        originalFile = null;
        builderVisible = true;
        workspace.hidden = false;
        byId("assessmentCreation").hidden = true;
        byId("workspaceTitle").textContent = `Edit draft: ${assessment.title}`;
        byId("workspaceDescription").textContent = "Edit this saved draft. Published assessments are read-only.";
        workspaceContent.replaceChildren();
        workspaceContent.hidden = true;
        showBuilder(assessment.questions || []);
        setFeedback("Draft restored from local storage.", "success");
      } catch (error) {
        setFeedback(error.message, "error");
      }
      return;
    }
    if (action === "preview-saved") {
      try {
        const result = await api.getAssessmentById(control.dataset.assessmentId);
        makePreview(result.data);
      } catch (error) {
        setFeedback(error.message, "error");
      }
      return;
    }
    if (action === "duplicate-saved") {
      try {
        const result = await api.duplicateAssessment(control.dataset.assessmentId);
        await loadSaved();
        setFeedback("Assessment duplicated as a new draft.", "success");
        assessment = result.data;
        workspace.hidden = false;
        byId("assessmentCreation").hidden = true;
        builderVisible = true;
        byId("workspaceTitle").textContent = `Edit draft: ${assessment.title}`;
        byId("workspaceDescription").textContent = "Duplicated assessments are editable drafts.";
        workspaceContent.replaceChildren();
        workspaceContent.hidden = true;
        showBuilder(assessment.questions);
      } catch (error) {
        setFeedback(error.message, "error");
      }
      return;
    }
    if (action === "delete-saved") {
      if (!window.confirm("Delete this saved assessment permanently from this browser?")) return;
      try {
        await api.deleteAssessment(control.dataset.assessmentId);
        await loadSaved();
        setFeedback("Assessment deleted.", "success");
      } catch (error) {
        setFeedback(error.message, "error");
      }
      return;
    }
    if (action === "publish-saved") {
      try {
        const result = await api.getAssessmentById(control.dataset.assessmentId);
        await doPublish(result.data);
      } catch (error) {
        setFeedback(error.message, "error");
      }
    }
  }

  document.addEventListener("click", (event) => {
    void handleClick(event);
  });

  document.addEventListener("input", (event) => {
    const target = event.target;
    if (target.id === "teacherSearchInput" || target.id === "savedAssessmentSearch") {
      searchTerm = target.value;
      loadSaved();
      return;
    }
    if (target.matches("[data-question-field]")) {
      const value = target.matches(".edu-math-rich-editor")
        ? window.eduMathInput.serializeField(target)
        : target.value;
      updateQuestion(target.dataset.questionId, target.dataset.questionField, value);
    } else if (target.matches("[data-option-field]")) {
      const question = assessment?.questions.find((item) => item.id === target.dataset.questionId);
      const option = question?.options.find((item) => item.id === target.dataset.optionId);
      if (option) option.text = target.matches(".edu-math-rich-editor")
        ? window.eduMathInput.serializeField(target)
        : target.value;
      renderSummary();
    } else if (target.matches("[data-config-form] input, [data-config-form] textarea")) {
      captureCurrentForm();
      const totalLine = $("[data-config-total]", workspaceContent);
      if (totalLine) {
        const count = assessment.questionType === "mixed"
          ? Number(assessment.mcqCount) + Number(assessment.essayCount)
          : Number(assessment.questionCount);
        const marks = assessment.questionType === "mixed"
          ? Number(assessment.mcqCount) * Number(assessment.mcqMarks) +
          Number(assessment.essayCount) * Number(assessment.essayMarks)
          : count * Number(assessment.questionType === "mcq" ? assessment.mcqMarks : assessment.essayMarks);
        totalLine.textContent = `Total questions: ${count} · Total marks: ${marks || 0}${assessment.method === "ai" ? ` · AI maximum: ${api.config.maxAiQuestions}` : ""}`;
      }
    }
  });

  document.addEventListener("change", (event) => {
    const target = event.target;
    if (target.matches("[data-question-field]")) {
      const value = target.matches(".edu-math-rich-editor")
        ? window.eduMathInput.serializeField(target)
        : target.value;
      updateQuestion(target.dataset.questionId, target.dataset.questionField, value);
    } else if (target.matches("[data-option-field]")) {
      const question = assessment?.questions.find((item) => item.id === target.dataset.questionId);
      const option = question?.options.find((item) => item.id === target.dataset.optionId);
      if (option) option.text = target.matches(".edu-math-rich-editor")
        ? window.eduMathInput.serializeField(target)
        : target.value;
      renderSummary();
    } else if (target.matches("[data-correct-option]")) {
      const question = assessment?.questions.find((item) => item.id === target.dataset.questionId);
      const index = question?.options.findIndex((option) => option.id === target.value);
      if (question && index >= 0) question.correctIndex = index;
      renderSummary();
    } else if (target.matches("[data-assessment-field]")) {
      if (target.dataset.assessmentField === "showRubricToStudents") {
        assessment.showRubricToStudents = target.checked;
      } else {
        assessment[target.dataset.assessmentField] = target.value;
        const heading = $(".as-summary h3");
        const details = $(".as-summary-heading p");
        if (heading) heading.textContent = assessment.title || "Untitled assessment";
        if (details) {
          const methodName = { upload: "Upload (mock extraction)", manual: "Manual", ai: "AI (simulated)" }[assessment.method];
          details.textContent = `${getCourseName(assessment.courseId)} · ${methodName}`;
        }
      }
    } else if (target.matches("[data-file-input]")) {
      void selectFile(target.files?.[0], target.dataset.fileInput);
      target.value = "";
    } else if (target.matches("[data-config-form] select, [data-config-form] input")) {
      if (target.name === "questionType") {
        captureCurrentForm();
        renderMethodForm();
        return;
      }
      if (target.name === "courseId" && assessment.method === "ai") {

        captureCurrentForm();

        assessment.lectureIds = [];

        const selectedCourseId = assessment.courseId;

        api.getAvailableLectures(selectedCourseId)
          .then((result) => {

            if (assessment.courseId !== selectedCourseId) return;

            lectures = result.data;

            renderMethodForm();

          })
          .catch((error) => setFeedback(error.message, "error"));

      } else captureCurrentForm();
    } else if (target.id === "savedStatusFilter" || target.id === "savedMethodFilter") {
      loadSaved();
    }
  });

  document.addEventListener("dragover", (event) => {
    const zone = event.target.closest("[data-dropzone]");
    if (!zone) return;
    event.preventDefault();
    zone.classList.add("drag-over");
  });
  document.addEventListener("dragleave", (event) => {
    const zone = event.target.closest("[data-dropzone]");
    if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("drag-over");
  });
  document.addEventListener("drop", (event) => {
    const zone = event.target.closest("[data-dropzone]");
    if (!zone) return;
    event.preventDefault();
    zone.classList.remove("drag-over");
    void selectFile(event.dataTransfer?.files?.[0], zone.dataset.dropzone);
  });

  document.addEventListener("keydown", (event) => {
    const zone = event.target.closest?.("[data-dropzone]");
    if (zone && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      $(`[data-file-input="${zone.dataset.dropzone}"]`, workspaceContent)?.click();
    }
    if (event.key === "Escape") closeTeacherSidebar();
  });

  function closeTeacherSidebar() {
    const sidebar = byId("teacherSidebar");
    const backdrop = byId("teacherBackdrop");
    const menuButton = byId("teacherMenuBtn");
    sidebar?.classList.remove("open");
    backdrop?.classList.remove("open");
    if (backdrop) backdrop.hidden = true;
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Open sidebar");
  }
  function openTeacherSidebar() {
    const sidebar = byId("teacherSidebar");
    const backdrop = byId("teacherBackdrop");
    const menuButton = byId("teacherMenuBtn");
    sidebar?.classList.add("open");
    if (backdrop) {
      backdrop.hidden = false;
      backdrop.classList.add("open");
    }
    menuButton?.setAttribute("aria-expanded", "true");
    menuButton?.setAttribute("aria-label", "Close sidebar");
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest("#teacherMenuBtn")) {
      if (byId("teacherMenuBtn")?.getAttribute("aria-expanded") === "true") closeTeacherSidebar();
      else openTeacherSidebar();
    }
    if (event.target.closest("#teacherBackdrop")) closeTeacherSidebar();
    const comingSoon = event.target.closest("[data-coming-soon]");
    if (comingSoon) {
      event.preventDefault();
      setFeedback(`${comingSoon.textContent.trim()} is coming soon. This destination is not available yet.`, "info");
      closeTeacherSidebar();
    }
    if (event.target.closest("#teacherLogoutBtn")) {
      setFeedback("Sign-out is not connected for the teacher demo, so no account state was changed.", "info");
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.matches("[data-method]")) {
      byId("assessmentContinue").disabled = false;
    }
  });

  async function start() {
    try {
      const result = await api.getCourses();

      courses = result.data;

      lectures = (await api.getAvailableLectures()).data;

      const continueButton = byId("assessmentContinue");

      continueButton.dataset.action = "continue";
      continueButton.disabled = true;

      document.querySelectorAll(
        'input[name="assessmentMethod"]'
      ).forEach((radio) => {
        radio.dataset.method = radio.value;
      });

      await loadSaved();

      /* OPEN ASSESSMENT FROM TEACHER DASHBOARD */

      const params = new URLSearchParams(
        window.location.search
      );

      const requestedAssessmentId =
        params.get("assessmentId");

      if (requestedAssessmentId) {

        const controls = Array.from(
          savedList.querySelectorAll(
            "[data-assessment-id]"
          )
        );

        const editButton = controls.find(
          control =>
            control.dataset.assessmentId ===
            requestedAssessmentId &&
            control.dataset.action === "edit-saved"
        );

        const previewButton = controls.find(
          control =>
            control.dataset.assessmentId ===
            requestedAssessmentId &&
            control.dataset.action === "preview-saved"
        );

        const targetButton =
          editButton || previewButton;

        if (targetButton) {

          targetButton.click();

        } else {

          setFeedback(
            "The requested assessment could not be found.",
            "error"
          );

        }

      }

      refreshIcons();

    } catch (error) {

      setFeedback(
        `Could not load assessment data: ${error.message}`,
        "error"
      );

    }
  }

  void start();
}


/* =========================================
   EduSaaS - Student Assessments
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const $ = id => document.getElementById(id);

  const grid = $("saAssessmentGrid");

  if (!grid) return;

  const api = window.eduApi?.assessment;
  const math = window.eduMathInput;

  const search = $("saSearch");
  const courseFilter = $("saCourseFilter");
  const statusFilter = $("saStatusFilter");
  const emptyState = $("saEmptyState");
  const feedback = $("saFeedback");

  let assessments = [];
  let attempts = [];
  let attempt = null;
  let index = 0;
  let timer = null;
  let busy = false;

  /* =========================================
     SHARED HELPERS
  ========================================= */

  function el(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined) {
      element.textContent = String(text);
    }

    return element;

  }

  function icon(name) {

    const element = document.createElement("i");

    element.setAttribute("data-lucide", name);

    return element;

  }

  function refreshIcons() {
    window.lucide?.createIcons?.();
  }

  function text(id, value) {

    const element = $(id);

    if (element) {
      element.textContent = value;
    }

  }

  function renderMath(node, value) {

    node.replaceChildren();

    if (math?.renderInline) {
      math.renderInline(node, value || "");
    } else {
      node.textContent = value || "";
    }

  }

  function showView(id) {

    [
      "saListView",
      "saTakeView",
      "saResultsView"
    ].forEach(name => {

      const element = $(name);

      if (element) {
        element.hidden = name !== id;
      }

    });

    window.scrollTo(0, 0);

    refreshIcons();

  }

  function showError(message = "") {

    const node = $("staFeedback");

    if (!node) return;

    node.textContent = message;
    node.hidden = !message;

  }

  function showListError(message = "") {

    feedback.textContent = message;
    feedback.hidden = !message;

  }

  /* =========================================
     STUDENT ATTEMPTS
  ========================================= */

  function history(id) {

    return attempts.filter(
      item => item.assessmentId === id
    );

  }

  function active(id) {

    return history(id).find(
      item => item.status === "in-progress"
    );

  }

  function latest(id) {

    return history(id)
      .filter(item => item.status === "submitted")
      .sort((a, b) => b.submittedAt - a.submittedAt)[0];

  }

  function isAnswered(question) {

    return Boolean(
      String(attempt?.answers?.[question.id] || "").trim()
    );

  }

  /* =========================================
     ASSESSMENT STATUS
  ========================================= */

  function getStatus(assessment) {

    if (active(assessment.id)) {
      return "in-progress";
    }

    if (latest(assessment.id)) {
      return "completed";
    }

    const startDate = Date.parse(
      assessment.start_date_time
    );

    if (!Number.isFinite(startDate)) {
      return "unavailable";
    }

    return startDate > Date.now()
      ? "upcoming"
      : "available";

  }

  function formatDate(value) {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not scheduled";
    }

    return date.toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short"
    });

  }

  /* =========================================
     ASSESSMENT STATISTICS
  ========================================= */

  function updateStatistics() {

    text(
      "saAvailableCount",
      assessments.filter(assessment =>
        ["available", "in-progress"].includes(
          getStatus(assessment)
        )
      ).length
    );

    text(
      "saUpcomingCount",
      assessments.filter(assessment =>
        getStatus(assessment) === "upcoming"
      ).length
    );

    text(
      "saCompletedCount",
      assessments.filter(assessment =>
        latest(assessment.id)
      ).length
    );

  }

  /* =========================================
     COURSE FILTER
  ========================================= */

  function renderCourseFilter() {

    const selected = courseFilter.value;

    courseFilter.replaceChildren(
      new Option("All courses", "all")
    );

    const courses = new Map(
      assessments.map(assessment => [
        assessment.courseId,
        assessment.courseName
      ])
    );

    courses.forEach((name, id) => {

      courseFilter.append(
        new Option(name, id)
      );

    });

    if (courses.has(selected)) {
      courseFilter.value = selected;
    }

  }

  /* =========================================
     ASSESSMENT CARD DETAILS
  ========================================= */

  function createDetail(iconName, label, value) {

    const detail = el("div", "sa-detail");

    const heading = el(
      "span",
      "sa-detail-label"
    );

    heading.append(
      icon(iconName),
      document.createTextNode(label)
    );

    detail.append(
      heading,
      el("strong", "", value)
    );

    return detail;

  }

  /* =========================================
     CREATE ASSESSMENT CARD
  ========================================= */

  function createAssessmentCard(assessment) {

    const status = getStatus(assessment);

    const card = el(
      "article",
      "sa-assessment-card"
    );

    const header = el(
      "div",
      "sa-card-header"
    );

    const cardIcon = el(
      "span",
      "sa-card-icon"
    );

    cardIcon.append(
      icon("clipboard-list")
    );

    const titleGroup = el(
      "div",
      "sa-card-title"
    );

    titleGroup.append(
      el("h3", "", assessment.title),
      el("p", "", assessment.courseName)
    );

    const statusLabels = {
      available: "Available",
      upcoming: "Upcoming",
      completed: "Completed",
      "in-progress": "In progress",
      unavailable: "Unavailable"
    };

    const statusBadge = el(
      "span",
      `sa-status sa-status-${status}`,
      statusLabels[status]
    );

    header.append(
      cardIcon,
      titleGroup,
      statusBadge
    );

    const details = el(
      "div",
      "sa-card-details"
    );

    details.append(

      createDetail(
        "clock",
        "Duration",
        `${assessment.duration_min ?? "—"} min`
      ),

      createDetail(
        "file-text",
        "Questions",
        assessment.questionCount
      ),

      createDetail(
        "award",
        "Total marks",
        assessment.totalMarks
      ),

      createDetail(
        "target",
        "Pass marks",
        assessment.pass_marks ?? "—"
      ),

      createDetail(
        "repeat",
        "Max attempts",
        assessment.max_attempt ?? "—"
      ),

      createDetail(
        "calendar",
        "Start date",
        formatDate(assessment.start_date_time)
      )

    );

    const remaining = Math.max(
      0,
      (Number(assessment.max_attempt) || 1)
      - history(assessment.id).length
    );

    const actions = el(
      "div",
      "sa-card-actions"
    );

    let buttonLabel = "Not available yet";

    if (active(assessment.id)) {

      buttonLabel = "Resume Assessment";

    } else if (remaining === 0) {

      buttonLabel = "No attempts remaining";

    } else if (status === "completed") {

      buttonLabel = "Retake Assessment";

    } else if (status === "available") {

      buttonLabel = "Start Assessment";

    }

    const startButton = el(
      "button",
      "btn btn-primary sa-start-btn",
      buttonLabel
    );

    startButton.type = "button";

    startButton.disabled =
      !active(assessment.id) &&
      (
        remaining === 0 ||
        !["available", "completed"].includes(status) ||
        Date.parse(assessment.start_date_time) > Date.now()
      );

    startButton.addEventListener(
      "click",
      () => openAssessment(assessment.id)
    );

    actions.append(startButton);

    if (latest(assessment.id)) {

      const resultsButton = el(
        "button",
        "btn btn-secondary",
        "View Results"
      );

      resultsButton.type = "button";

      resultsButton.addEventListener(
        "click",
        () => showResults(latest(assessment.id))
      );

      actions.append(resultsButton);

    }

    card.append(
      header,
      details,
      el(
        "p",
        "sa-attempts-note",
        `Attempts remaining: ${remaining}`
      ),
      actions
    );

    return card;

  }

  /* =========================================
     RENDER ASSESSMENT LIST
  ========================================= */

  function renderAssessments() {

    const term = search.value
      .trim()
      .toLowerCase();

    const filtered = assessments.filter(assessment => {

      const matchesSearch =
        `${assessment.title} ${assessment.courseName}`
          .toLowerCase()
          .includes(term);

      const matchesCourse =
        courseFilter.value === "all" ||
        assessment.courseId === courseFilter.value;

      const status = getStatus(assessment);

      const matchesStatus =
        statusFilter.value === "all" ||
        status === statusFilter.value ||
        (
          statusFilter.value === "available" &&
          status === "in-progress"
        );

      return matchesSearch &&
        matchesCourse &&
        matchesStatus;

    });

    grid.replaceChildren();

    filtered.forEach(assessment => {

      grid.append(
        createAssessmentCard(assessment)
      );

    });

    emptyState.hidden = filtered.length !== 0;

    text(
      "saAssessmentCount",
      `${filtered.length} assessment${filtered.length === 1 ? "" : "s"}`
    );

    updateStatistics();

    refreshIcons();

  }

  /* =========================================
     LOAD PUBLISHED ASSESSMENTS
  ========================================= */

  async function loadAssessments() {

    try {

      if (
        !api?.getPublishedAssessments ||
        !api?.getStudentAttempts
      ) {
        throw new Error(
          "Student Assessment API is unavailable."
        );
      }

      const [result, historyResult] =
        await Promise.all([

          api.getPublishedAssessments(),

          api.getStudentAttempts()

        ]);

      assessments = result.data;

      attempts = historyResult.data;

      showListError();

      renderCourseFilter();

      renderAssessments();

    } catch (error) {

      showListError(error.message);

    }

  }

  /* =========================================
     ASSESSMENT PROGRESS
  ========================================= */

  function renderProgress() {

    if (!attempt) return;

    const total = attempt.questions.length;

    const answered = attempt.questions.filter(
      isAnswered
    ).length;

    text(
      "staProgressText",
      `Question ${index + 1} of ${total}`
    );

    text(
      "staAnswered",
      `${answered} of ${total} answered`
    );

    $("staProgressBar").style.width =
      `${total ? answered / total * 100 : 0}%`;

    const navigation = $("staQuestionNav");

    navigation.replaceChildren();

    attempt.questions.forEach((question, position) => {

      const button = el(
        "button",
        "sta-nav-button",
        position + 1
      );

      button.type = "button";

      button.classList.toggle(
        "is-current",
        position === index
      );

      button.classList.toggle(
        "is-answered",
        isAnswered(question)
      );

      button.setAttribute(
        "aria-label",
        `Question ${position + 1}`
      );

      button.addEventListener(
        "click",
        () => goToQuestion(position)
      );

      navigation.append(button);

    });

  }

  /* =========================================
     SAVE STUDENT ANSWER
  ========================================= */

  function saveAnswer(question, value) {

    if (busy || !attempt) return;

    if (Date.now() >= attempt.expiresAt) {

      void submitAssessment(true);

      return;

    }

    try {

      const result = api.saveStudentAnswer(
        attempt.id,
        question.id,
        value
      );

      attempt = result.data;

      renderProgress();

      showError();

    } catch (error) {

      showError(error.message);

    }

  }

  /* =========================================
     RENDER MCQ ANSWERS
  ========================================= */

  function renderMCQ(question, area) {

    question.options.forEach((option, position) => {

      const label = el(
        "label",
        "sta-option"
      );

      const radio = el("input");

      radio.type = "radio";

      radio.name = `answer-${question.id}`;

      radio.value = option.id;

      radio.checked =
        attempt.answers[question.id] === option.id;

      label.classList.toggle(
        "is-selected",
        radio.checked
      );

      const letter = el(
        "span",
        "sta-option-letter",
        String.fromCharCode(65 + position)
      );

      const optionText = el(
        "span",
        "sta-option-text"
      );

      renderMath(
        optionText,
        option.text
      );

      label.append(
        radio,
        letter,
        optionText
      );

      radio.addEventListener("change", () => {

        saveAnswer(question, option.id);

        area.querySelectorAll(".sta-option")
          .forEach(item => {

            item.classList.toggle(
              "is-selected",
              item.querySelector("input").checked
            );

          });

      });

      area.append(label);

    });

  }

  /* =========================================
     RENDER ESSAY ANSWER
  ========================================= */

  function renderEssay(question, area) {

    area.append(
      el(
        "p",
        "sta-answer-label",
        "Your answer"
      )
    );

    const savedAnswer =
      attempt.answers[question.id] || "";

    if (
      math?.createField &&
      math?.createButton &&
      math?.serializeField
    ) {

      const editor = math.createField(
        savedAnswer,
        {
          "aria-label": "Your answer",
          "aria-multiline": "true",
          "data-rows": "6"
        }
      );

      const wrapper = el(
        "div",
        "edu-math-input sta-essay-input"
      );

      const mathButton = math.createButton(
        editor,
        "Your answer"
      );

      wrapper.append(
        editor,
        mathButton
      );

      editor.addEventListener("input", () => {

        saveAnswer(
          question,
          math.serializeField(editor)
        );

      });

      area.append(wrapper);

    } else {

      const textarea = el(
        "textarea",
        "form-control sta-essay-textarea"
      );

      textarea.rows = 7;

      textarea.value = savedAnswer;

      textarea.placeholder =
        "Write your answer here...";

      textarea.addEventListener("input", () => {

        saveAnswer(
          question,
          textarea.value
        );

      });

      area.append(textarea);

    }

  }

  /* =========================================
     RENDER CURRENT QUESTION
  ========================================= */

  function renderQuestion() {

    if (!attempt) return;

    const question = attempt.questions[index];

    if (!question) return;

    text(
      "staQuestionNumber",
      `Question ${index + 1}`
    );

    text(
      "staQuestionType",
      question.type === "mcq"
        ? "MULTIPLE CHOICE"
        : "ESSAY"
    );

    text(
      "staQuestionMarks",
      `${question.marks} marks`
    );

    const questionText = $("staQuestionText");

    renderMath(
      questionText,
      question.text
    );

    if (question.image) {

      const image = el(
        "img",
        "sta-question-image"
      );

      image.src = question.image;

      image.alt = "Question image";

      questionText.append(image);

    }

    const area = $("staAnswerArea");

    area.replaceChildren();

    if (question.type === "mcq") {

      renderMCQ(question, area);

    } else {

      renderEssay(question, area);

    }

    $("staPrevious").disabled = index === 0;

    text(
      "staNext",
      index === attempt.questions.length - 1
        ? "Finish Assessment"
        : "Next Question"
    );

    renderProgress();

    refreshIcons();

  }

  /* =========================================
     QUESTION NAVIGATION
  ========================================= */

  function goToQuestion(position) {

    if (
      busy ||
      !attempt ||
      position < 0 ||
      position >= attempt.questions.length
    ) return;

    if (Date.now() >= attempt.expiresAt) {

      void submitAssessment(true);

      return;

    }

    try {

      const result = api.saveStudentPosition(
        attempt.id,
        position
      );

      attempt = result.data;

      index = position;

      renderQuestion();

    } catch (error) {

      showError(error.message);

    }

  }

  /* =========================================
     ASSESSMENT TIMER
  ========================================= */

  function updateTimer() {

    if (!attempt || busy) return;

    const seconds = Math.max(
      0,
      Math.ceil(
        (attempt.expiresAt - Date.now()) / 1000
      )
    );

    const minutes = String(
      Math.floor(seconds / 60)
    ).padStart(2, "0");

    const remainingSeconds = String(
      seconds % 60
    ).padStart(2, "0");

    text(
      "staTimer",
      `${minutes}:${remainingSeconds}`
    );

    $("staTimerBox")?.classList.toggle(
      "is-urgent",
      seconds <= 300
    );

    if (seconds === 0) {

      void submitAssessment(true);

    }

  }

  /* =========================================
     START OR RESUME ASSESSMENT
  ========================================= */

  async function openAssessment(id) {

    if (busy) return;

    if (!$("saTakeView") || !$("staPlayer")) {

      showListError(
        "Assessment player HTML is missing."
      );

      return;

    }

    busy = true;

    try {

      const result =
        await api.startStudentAssessment(id);

      attempt = result.data;

      index = attempt.currentIndex || 0;

      text("staTitle", attempt.title);

      text("staCourse", attempt.courseName);

      $("staPlayer").hidden = false;

      $("staPlayer").inert = false;

      $("staSubmit").disabled = false;

      showView("saTakeView");

      showError();

      if (math?.prepare) {

        void math.prepare()
          .then(() => {

            math.settleInitialization?.();

          })
          .catch(error => {

            math.settleInitialization?.(error);

          });

      }

      renderQuestion();

      clearInterval(timer);

      timer = setInterval(
        updateTimer,
        1000
      );

    } catch (error) {

      showListError(error.message);

      showError(error.message);

    } finally {

      busy = false;

      if (attempt) {

        updateTimer();

      }

    }

  }

  /* =========================================
     CREATE QUESTION RESULT
  ========================================= */

  function createResultCard(
    submittedAttempt,
    question,
    position
  ) {

    const result = submittedAttempt.results.find(
      item => item.questionId === question.id
    );

    if (!result) return null;

    const card = el(
      "article",
      "sar-question-card"
    );

    const header = el(
      "div",
      "sar-question-header"
    );

    header.append(

      el(
        "h3",
        "",
        `Question ${position + 1} — ${question.type.toUpperCase()}`
      ),

      el(
        "strong",
        "sar-question-marks",
        `${result.marks ?? "—"} / ${result.maxMarks}`
      )

    );

    const prompt = el(
      "div",
      "sar-question-text"
    );

    renderMath(
      prompt,
      question.text
    );

    if (question.image) {

      const image = el(
        "img",
        "sar-question-image"
      );

      image.src = question.image;

      image.alt = "Question image";

      prompt.append(image);

    }

    const answer = el(
      "div",
      "sar-student-answer"
    );

    const answerText = el("div");

    const savedAnswer =
      submittedAttempt.answers[question.id];

    const displayedAnswer =
      question.type === "mcq"
        ? question.options.find(
          option => option.id === savedAnswer
        )?.text
        : savedAnswer;

    renderMath(
      answerText,
      displayedAnswer || "Not answered"
    );

    answer.append(
      el("small", "", "Your answer"),
      answerText
    );

    const statusLabels = {
      correct: "Correct answer",
      incorrect: "Incorrect answer",
      partial: "Partially correct",
      pending: "Awaiting grading"
    };

    const status = el(
      "div",
      `sar-feedback-status sar-status-${result.status}`,
      statusLabels[result.status] || "Awaiting grading"
    );

    card.append(
      header,
      prompt,
      answer,
      status
    );

    /* No explanation for full marks */

    if (
      result.status !== "correct" &&
      result.feedback?.length
    ) {

      const explanation = el(
        "div",
        "sar-explanation"
      );

      explanation.append(

        el(
          "strong",
          "",
          result.status === "pending"
            ? "Grading status"
            : "Explanation"
        )

      );

      result.feedback.forEach(message => {

        const paragraph = el("p");

        renderMath(
          paragraph,
          message
        );

        explanation.append(paragraph);

      });

      card.append(explanation);

    }

    return card;

  }

  /* =========================================
     STUDENT ASSESSMENT CONFETTI CELEBRATION
  ========================================= */

  function celebrateAssessment(submittedAttempt) {

    if (!submittedAttempt) return;

    if (submittedAttempt.gradingStatus !== "graded") {
      return;
    }

    const earnedMarks = Number(
      submittedAttempt.earnedMarks
    );

    const totalMarks = Number(
      submittedAttempt.totalMarks
    );

    const lostMarks = totalMarks - earnedMarks;

    /* Celebrate full marks or losing only one mark */

    if (
      !Number.isFinite(earnedMarks) ||
      !Number.isFinite(totalMarks) ||
      totalMarks <= 0 ||
      earnedMarks <= 0 ||
      lostMarks < -0.000001 ||
      lostMarks > 1.000001
    ) {
      return;
    }

    if (typeof window.confetti !== "function") {
      return;
    }

    const colors = [
      "#62C4B5",
      "#F0787B",
      "#1F2D3D",
      "#F4C95D",
      "#DFF3F2"
    ];

    /* Left side celebration */

    window.confetti({
      particleCount: 100,
      angle: 60,
      spread: 85,
      startVelocity: 55,
      gravity: 1.2,
      ticks: 150,
      origin: {
        x: 0,
        y: 0.7
      },
      colors,
      zIndex: 9999,
      disableForReducedMotion: true
    });

    /* Right side celebration */

    window.confetti({
      particleCount: 100,
      angle: 120,
      spread: 85,
      startVelocity: 55,
      gravity: 1.2,
      ticks: 150,
      origin: {
        x: 1,
        y: 0.7
      },
      colors,
      zIndex: 9999,
      disableForReducedMotion: true
    });

  }

  /* =========================================
     SHOW ASSESSMENT RESULTS
  ========================================= */

  function showResults(submittedAttempt) {

    if (!submittedAttempt) return;

    if (!$("saResultsView")) {

      showListError(
        "Assessment results HTML is missing."
      );

      return;

    }

    const pending =
      submittedAttempt.gradingStatus === "pending";

    const passed =
      submittedAttempt.earnedMarks >=
      submittedAttempt.passMarks;

    const percentage =
      submittedAttempt.totalMarks > 0
        ? Math.round(
          submittedAttempt.earnedMarks /
          submittedAttempt.totalMarks * 1000
        ) / 10
        : 0;

    text(
      "sarAssessmentTitle",
      submittedAttempt.title
    );

    text(
      "sarScore",
      `${pending ? "—" : submittedAttempt.earnedMarks} / ${submittedAttempt.totalMarks}`
    );

    text(
      "sarPercentage",
      pending ? "Pending" : `${percentage}%`
    );

    text(
      "sarPassMarks",
      submittedAttempt.passMarks
    );

    text(
      "sarCorrectCount",
      submittedAttempt.results.filter(
        item => item.status === "correct"
      ).length
    );

    text(
      "sarAttempt",
      submittedAttempt.attemptNumber
    );

    text(
      "sarStatus",
      pending
        ? "Grading pending"
        : passed
          ? "Passed"
          : "Not passed"
    );

    const status = $("sarStatus");

    status.classList.remove(
      "sar-status-pending",
      "sar-status-correct",
      "sar-status-incorrect"
    );

    status.classList.add(
      pending
        ? "sar-status-pending"
        : passed
          ? "sar-status-correct"
          : "sar-status-incorrect"
    );

    const area = $("sarQuestionResults");

    area.replaceChildren();

    if (pending) {

      area.append(

        el(
          "p",
          "sar-pending-message",
          "Multiple-choice answers are graded. Essay answers are awaiting grading."
        )

      );

    }

    submittedAttempt.questions.forEach(
      (question, position) => {

        const card = createResultCard(
          submittedAttempt,
          question,
          position
        );

        if (card) {
          area.append(card);
        }

      }
    );

    showView("saResultsView");

  }

  /* =========================================
     SUBMIT ASSESSMENT
  ========================================= */

  async function submitAssessment(auto = false) {

    if (!attempt || busy) return;

    if (!auto) {

      const unanswered =
        attempt.questions.filter(
          question => !isAnswered(question)
        ).length;

      const message = unanswered > 0

        ? `You have ${unanswered} unanswered question(s). Submit your assessment?`

        : "Submit your assessment?";

      if (!window.confirm(message)) return;

    }

    busy = true;

    $("staPlayer").inert = true;

    $("staSubmit").disabled = true;

    try {

      const result =
        await api.submitStudentAssessment(
          attempt.id
        );

      attempt = result.data;

      clearInterval(timer);

      showResults(attempt);

      celebrateAssessment(attempt);

      if (auto) {

        $("sarQuestionResults").prepend(

          el(
            "p",
            "sar-pending-message",
            "Time is up. Your assessment was submitted automatically."
          )

        );

      }

      attempt = null;

      await loadAssessments();

    } catch (error) {

      showError(error.message);

      $("staPlayer").inert = false;

      $("staSubmit").disabled = false;

    } finally {

      busy = false;

    }

  }

  /* =========================================
     PREVIOUS QUESTION
  ========================================= */

  $("staPrevious")?.addEventListener(
    "click",
    () => goToQuestion(index - 1)
  );

  /* =========================================
     NEXT QUESTION
  ========================================= */

  $("staNext")?.addEventListener("click", () => {

    if (!attempt) return;

    if (index === attempt.questions.length - 1) {

      void submitAssessment();

    } else {

      goToQuestion(index + 1);

    }

  });

  /* =========================================
     SUBMIT BUTTON
  ========================================= */

  $("staSubmit")?.addEventListener(
    "click",
    () => submitAssessment()
  );

  /* =========================================
     BACK TO ASSESSMENT LIST
  ========================================= */

  $("staBack")?.addEventListener("click", () => {

    if (busy) return;

    if (attempt) {

      const confirmed = window.confirm(
        "Your answers are saved, but the timer will continue. Leave assessment?"
      );

      if (!confirmed) return;

    }

    clearInterval(timer);

    attempt = null;

    showView("saListView");

    void loadAssessments();

  });

  /* =========================================
     BACK FROM RESULTS
  ========================================= */

  $("sarBack")?.addEventListener("click", () => {

    showView("saListView");

    void loadAssessments();

  });

  /* =========================================
     SEARCH AND FILTERS
  ========================================= */

  search.addEventListener(
    "input",
    renderAssessments
  );

  courseFilter.addEventListener(
    "change",
    renderAssessments
  );

  statusFilter.addEventListener(
    "change",
    renderAssessments
  );

  /* =========================================
     STORAGE SYNCHRONIZATION
  ========================================= */

  window.addEventListener("storage", event => {

    if (
      event.key === "edusaas.assessments.v1" ||
      event.key === "edusaas.student-assessment-attempts.v1" ||
      event.key === null
    ) {

      void loadAssessments();

    }

  });

  window.addEventListener("focus", () => {

    void loadAssessments();

  });

  setInterval(
    loadAssessments,
    30000
  );

  /* =========================================
     INITIAL RENDER
  ========================================= */

  void loadAssessments();

});


/* =========================================
   EduSaaS - Teacher Assessment Grading
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const $ = id => document.getElementById(id);

  const dialog = $("teacherGradingDialog");

  if (!dialog) return;

  const api = window.eduApi?.assessment;

  const math = window.eduMathInput;

  const submissionsArea = $("tgSubmissions");

  const workspace = $("tgWorkspace");

  const questionsArea = $("tgQuestions");

  const form = $("tgForm");

  const publishButton = $("tgPublish");

  let assessmentId = null;

  let selectedAttempt = null;

  let gradeControls = [];

  let busy = false;


  /* =========================================
     SHARED HELPERS
  ========================================= */

  function el(tag, className = "", text = "") {

    const node = document.createElement(tag);

    if (className) {

      node.className = className;

    }

    if (text !== "") {

      node.textContent = text;

    }

    return node;

  }

  function text(id, value) {

    const node = $(id);

    if (node) {

      node.textContent = value;

    }

  }

  function refreshIcons() {

    window.lucide?.createIcons();

  }

  function renderMath(node, value) {

    node.replaceChildren();

    if (math?.renderInline) {

      math.renderInline(node, value || "");

    } else {

      node.textContent = value || "";

    }

  }

  function round(value) {

    return Math.round(value * 10000) / 10000;

  }

  function feedback(message = "", error = false) {

    const node = $("tgFeedback");

    node.textContent = message;

    node.classList.toggle("tg-error", error);

  }

  function makeButton(label, handler, primary = false) {

    const button = el(
      "button",
      primary ? "btn btn-primary" : "btn btn-secondary",
      label
    );

    button.type = "button";

    button.addEventListener("click", handler);

    return button;

  }

  function infoBlock(label, value, className = "") {

    const block = el(
      "div",
      `tg-info-block ${className}`
    );

    const content = el("div", "tg-math-content");

    renderMath(content, value);

    block.append(
      el("strong", "tg-info-label", label),
      content
    );

    return block;

  }


  /* =========================================
     LOAD SUBMISSIONS
  ========================================= */

  async function loadSubmissions() {

    selectedAttempt = null;

    gradeControls = [];

    workspace.hidden = true;

    submissionsArea.hidden = false;

    text("tgTitle", "Assessment Submissions");

    text(
      "tgSubtitle",
      "Review and grade submitted assessments."
    );

    feedback();

    submissionsArea.replaceChildren(

      el("p", "tg-empty", "Loading submissions...")

    );

    try {

      const result = await api.getTeacherSubmissions(
        assessmentId
      );

      renderSubmissions(result.data);

    } catch (error) {

      submissionsArea.replaceChildren();

      feedback(error.message, true);

    }

  }


  /* =========================================
     RENDER SUBMISSIONS
  ========================================= */

  function renderSubmissions(submissions) {

    submissionsArea.replaceChildren();

    const pendingCount = submissions.filter(
      attempt => attempt.gradingStatus === "pending"
    ).length;

    const gradedCount = submissions.filter(
      attempt => attempt.gradingStatus === "graded"
    ).length;

    const stats = el("div", "tg-stats");

    [

      ["Submissions", submissions.length],

      ["Pending grading", pendingCount],

      ["Graded", gradedCount]

    ].forEach(([label, value]) => {

      const card = el("div", "tg-stat");

      card.append(

        el("span", "", label),

        el("strong", "", String(value))

      );

      stats.append(card);

    });

    submissionsArea.append(stats);

    if (!submissions.length) {

      submissionsArea.append(

        el(
          "p",
          "tg-empty",
          "No students have submitted this assessment yet."
        )

      );

      return;

    }

    const list = el("div", "tg-submission-list");

    submissions.forEach(attempt => {

      const pending =
        attempt.gradingStatus === "pending";

      const card = el("article", "tg-submission-card");

      const details = el("div", "tg-submission-details");

      details.append(

        el(
          "h3",
          "",
          attempt.studentName || "Demo Student"
        ),

        el(
          "p",
          "",
          `Attempt ${attempt.attemptNumber}`
        ),

        el(
          "small",
          "",
          new Date(attempt.submittedAt).toLocaleString()
        )

      );

      const status = el(

        "span",

        pending
          ? "tg-status tg-status-pending"
          : "tg-status tg-status-graded",

        pending ? "Pending grading" : "Graded"

      );

      const score = el(

        "strong",

        "tg-submission-score",

        pending
          ? `— / ${attempt.totalMarks}`
          : `${attempt.earnedMarks} / ${attempt.totalMarks}`

      );

      const button = makeButton(

        pending && attempt.gradingMethod !== "ai"
          ? "Grade Submission"
          : "View Results",

        () => openSubmission(attempt),

        pending

      );

      card.append(
        details,
        status,
        score,
        button
      );

      list.append(card);

    });

    submissionsArea.append(list);

    refreshIcons();

  }


  /* =========================================
     LIVE TOTAL SCORE
  ========================================= */

  function updateScore() {

    if (!selectedAttempt) return;

    const existingMarks = selectedAttempt.results.reduce(

      (sum, result) =>
        sum + Number(result.marks || 0),

      0

    );

    const manualMarks = gradeControls.reduce(

      (sum, question) => {

        return sum + question.criteria.reduce(

          (total, criterion) =>
            total + Number(criterion.input.value || 0),

          0

        );

      },

      0

    );

    text(

      "tgScore",

      `${round(existingMarks + manualMarks)} / ${selectedAttempt.totalMarks}`

    );

  }


  /* =========================================
     RUBRIC CRITERION
  ========================================= */

  function renderCriterion(criterion) {

    const card = el("div", "tg-criterion");

    const heading = el("div", "tg-criterion-heading");

    heading.append(

      el("h4", "", criterion.name),

      el(
        "span",
        "tg-max-marks",
        `${criterion.marks} Marks`
      )

    );

    card.append(heading);

    if (criterion.evaluates) {

      card.append(

        infoBlock(
          "Evaluates",
          criterion.evaluates
        )

      );

    }

    if (criterion.keyPoints) {

      card.append(

        infoBlock(
          "Expected Key Points",
          criterion.keyPoints
        )

      );

    }

    const guide = el("div", "tg-credit-guide");

    [

      ["Full Credit", criterion.fullCredit],

      ["Partial Credit", criterion.partialCredit],

      ["No Credit", criterion.noCredit]

    ].forEach(([label, value]) => {

      if (value) {

        guide.append(
          infoBlock(label, value)
        );

      }

    });

    card.append(guide);

    /* Criterion marks */

    const marksLabel = el(
      "label",
      "tg-field",
      "Awarded Marks"
    );

    const input = el("input", "form-control");

    input.type = "number";

    input.min = "0";

    input.max = String(criterion.marks);

    input.step = "any";

    input.required = true;

    input.placeholder = `0 – ${criterion.marks}`;

    marksLabel.append(input);

    /* Deduction feedback */

    const reasonLabel = el(
      "label",
      "tg-field",
      "Missing Points / Reason for Deduction"
    );

    const reason = el("textarea", "form-control");

    reason.rows = 3;

    reason.placeholder =
      "Explain what is missing from the student's answer.";

    reasonLabel.append(reason);

    reasonLabel.hidden = true;

    const deduction = el("p", "tg-deduction");

    input.addEventListener("input", () => {

      const entered = input.value !== "";

      const awarded = Number(input.value);

      const lost = round(
        Number(criterion.marks) - awarded
      );

      const valid =
        entered &&
        Number.isFinite(awarded) &&
        awarded >= 0 &&
        awarded <= Number(criterion.marks);

      const requiresReason = valid && lost > 0;

      reasonLabel.hidden = !requiresReason;

      reason.required = requiresReason;

      deduction.textContent = requiresReason
        ? `Deducted: ${lost} mark(s)`
        : "";

      updateScore();

    });

    card.append(
      marksLabel,
      deduction,
      reasonLabel
    );

    return {

      card,

      criterionId: criterion.id,

      input,

      reason

    };

  }


  /* =========================================
     RENDER QUESTION
  ========================================= */

  function renderQuestion(question, index, attempt) {

    const result = attempt.results.find(
      item => item.questionId === question.id
    );

    if (!result) return;

    const key = attempt.gradingKeys?.[question.id] || {};

    const card = el("article", "tg-question-card");

    const heading = el("div", "tg-question-heading");

    heading.append(

      el(
        "h3",
        "",
        `Question ${index + 1} — ${question.type.toUpperCase()}`
      ),

      el(
        "strong",
        "tg-max-marks",
        `${question.marks} Marks`
      )

    );

    card.append(heading);

    const prompt = el("div", "tg-question-text");

    renderMath(prompt, question.text);

    card.append(prompt);

    /* Question image */

    if (question.image) {

      const image = el("img", "tg-question-image");

      image.src = question.image;

      image.alt = "Question image";

      card.append(image);

    }

    /* Student answer */

    const savedAnswer = attempt.answers[question.id];

    const studentAnswer = question.type === "mcq"

      ? question.options.find(
        option => option.id === savedAnswer
      )?.text

      : savedAnswer;

    card.append(

      infoBlock(

        "Student Answer",

        studentAnswer || "Not answered",

        "tg-student-answer"

      )

    );

    /* Automatically graded MCQ */

    if (question.type === "mcq") {

      card.append(

        infoBlock(

          "Correct Answer",

          key.correctAnswer,

          "tg-model-answer"

        ),

        el(

          "p",

          result.status === "correct"
            ? "tg-correct"
            : "tg-incorrect",

          `Automatically graded: ${result.marks} / ${result.maxMarks}`

        )

      );

      if (result.feedback?.length) {

        result.feedback.forEach(message => {

          card.append(
            infoBlock("Feedback", message)
          );

        });

      }

      questionsArea.append(card);

      return;

    }

    /* Essay model answer */

    card.append(

      infoBlock(

        "Model Answer",

        key.modelAnswer || "No model answer available.",

        "tg-model-answer"

      )

    );

    /* Already graded or unanswered essay */

    if (result.status !== "pending") {

      card.append(

        el(

          "strong",

          "tg-final-marks",

          `Final grade: ${result.marks} / ${result.maxMarks}`

        )

      );

      result.rubricResults?.forEach(criterion => {

        card.append(

          infoBlock(

            `${criterion.name} — ${criterion.marks}/${criterion.maxMarks}`,

            criterion.feedback || "No deduction."

          )

        );

      });

      result.feedback?.forEach(message => {

        card.append(
          infoBlock("Feedback", message)
        );

      });

      questionsArea.append(card);

      return;

    }
    if (attempt.gradingMethod === "ai") {

      card.append(
        el(
          "p",
          "as-note",
          "Awaiting AI grading. Manual grading is disabled."
        )
      );

      questionsArea.append(card);

      return;

    }
    /* Manual essay grading */

    card.append(
      el("h3", "tg-rubric-title", "Rubric Grading")
    );

    const rubric = key.rubric || [];

    const controls = [];

    rubric.forEach(criterion => {

      const control = renderCriterion(criterion);

      controls.push(control);

      card.append(control.card);

    });

    if (!rubric.length) {

      card.append(

        el(
          "p",
          "tg-error",
          "This essay has no grading rubric."
        )

      );

    }

    /* Additional teacher feedback */

    const feedbackLabel = el(
      "label",
      "tg-field",
      "Additional Teacher Feedback (Optional)"
    );

    const feedbackInput = el(
      "textarea",
      "form-control"
    );

    feedbackInput.rows = 3;

    feedbackInput.placeholder =
      "Add any additional comments.";

    feedbackLabel.append(feedbackInput);

    card.append(feedbackLabel);

    gradeControls.push({

      questionId: question.id,

      criteria: controls,

      feedbackInput

    });

    questionsArea.append(card);

  }


  /* =========================================
     OPEN SUBMISSION
  ========================================= */

  function openSubmission(attempt) {

    selectedAttempt = attempt;

    gradeControls = [];

    feedback();

    submissionsArea.hidden = true;

    workspace.hidden = false;

    questionsArea.replaceChildren();

    text("tgTitle", attempt.title);

    text(
      "tgSubtitle",
      "Review student answers and grading criteria."
    );

    text(
      "tgStudent",
      attempt.studentName || "Demo Student"
    );

    text("tgAttempt", attempt.attemptNumber);

    attempt.questions.forEach((question, index) => {

      renderQuestion(question, index, attempt);

    });

    publishButton.hidden =
      attempt.gradingStatus === "graded" ||
      attempt.gradingMethod === "ai";

    updateScore();

    refreshIcons();

    dialog.scrollTop = 0;

  }


  /* =========================================
     PUBLISH FINAL RESULTS
  ========================================= */

  form.addEventListener("submit", async event => {

    event.preventDefault();

    if (!selectedAttempt || busy) return;

    if (!form.reportValidity()) return;

    const essayGrades = gradeControls.map(question => ({

      questionId: question.questionId,

      feedback: question.feedbackInput.value.trim(),

      criteria: question.criteria.map(criterion => ({

        criterionId: criterion.criterionId,

        marks: criterion.input.value,

        feedback: criterion.reason.value.trim()

      }))

    }));

    const confirmed = window.confirm(

      "Publish final grades? The student will be able to view the completed results."

    );

    if (!confirmed) return;

    busy = true;

    publishButton.disabled = true;

    publishButton.textContent = "Publishing...";

    feedback();

    try {

      await api.publishEssayGrades(

        selectedAttempt.id,

        essayGrades

      );

      await loadSubmissions();

      feedback("Results published successfully.");

    } catch (error) {

      feedback(error.message, true);

    } finally {

      busy = false;

      publishButton.disabled = false;

      publishButton.textContent = "Publish Results";

      refreshIcons();

    }

  });


  /* =========================================
     DIALOG CONTROLS
  ========================================= */

  function canLeave() {

    if (busy) return false;

    const hasUnsavedGrades =

      selectedAttempt?.gradingStatus === "pending" &&

      gradeControls.some(question =>

        question.feedbackInput.value.trim() ||

        question.criteria.some(criterion =>

          criterion.input.value !== "" ||

          criterion.reason.value.trim()

        )

      );

    return !hasUnsavedGrades || window.confirm(

      "Leave without publishing these grades?"

    );

  }

  $("tgClose").addEventListener("click", () => {

    if (canLeave()) {

      dialog.close();

    }

  });

  $("tgBack").addEventListener("click", () => {

    if (canLeave()) {

      loadSubmissions();

    }

  });

  dialog.addEventListener("cancel", event => {

    if (!canLeave()) {

      event.preventDefault();

    }

  });

  window.eduTeacherGrading = {

    async open(id) {

      if (busy) return;

      busy = true;

      try {

        assessmentId = id;

        await loadSubmissions();

        if (!dialog.open) {

          dialog.showModal();

        }

        dialog.scrollTop = 0;

        refreshIcons();

      } finally {

        busy = false;

      }

    }

  };

});


/* ==========================================
   STUDENT - BROWSE PUBLIC COURSES
========================================== */

document.addEventListener("DOMContentLoaded", () => {

  const grid = document.getElementById("bcCourseGrid");

  if (!grid) return;

  const search = document.getElementById("bcSearch");
  const category = document.getElementById("bcCategory");
  const level = document.getElementById("bcLevel");
  const count = document.getElementById("bcCount");
  const empty = document.getElementById("bcEmpty");
  const feedback = document.getElementById("bcFeedback");

  const storageKey = "edusaas.student-enrolled-courses.v1";

  /* PUBLIC COURSES PAGINATION */

  const bcPageSize = 6;

  let bcVisibleCount = bcPageSize;

  const bcLoadMoreWrapper =
    document.getElementById("bcLoadMoreWrapper");

  const bcLoadMoreButton =
    document.getElementById("bcLoadMore");

  const bcShowingCount =
    document.getElementById("bcShowingCount");


  /* MOCK PUBLIC COURSES */

  const publicCourses = [

    {
      id: "python-fundamentals",
      title: "Python Fundamentals",
      category: "Programming",
      description:
        "Learn Python programming from the basics and build your first applications.",
      instructor: "Demo Instructor",
      level: "Beginner",
      totalLessons: 12,
      image:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80"
    },

    {
      id: "intro-data-science",
      title: "Introduction to Data Science",
      category: "Data Science",
      description:
        "Explore data analysis, visualization and essential data science concepts.",
      instructor: "Demo Instructor",
      level: "Beginner",
      totalLessons: 15,
      image:
        "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80"
    },

    {
      id: "machine-learning",
      title: "Machine Learning",
      category: "Artificial Intelligence",
      description:
        "Discover machine learning algorithms and intelligent prediction models.",
      instructor: "Demo Instructor",
      level: "Intermediate",
      totalLessons: 18,
      image:
        "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=80"
    },

    {
      id: "javascript-essentials",
      title: "JavaScript Essentials",
      category: "Programming",
      description:
        "Create interactive web applications and master modern JavaScript concepts.",
      instructor: "Demo Instructor",
      level: "Beginner",
      totalLessons: 14,
      image:
        "https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=800&auto=format&fit=crop&q=80"
    },

    {
      id: "data-visualization",
      title: "Data Visualization",
      category: "Data Science",
      description:
        "Transform complex datasets into meaningful charts and interactive dashboards.",
      instructor: "Demo Instructor",
      level: "Intermediate",
      totalLessons: 10,
      image:
        "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80"
    },

    {
      id: "computer-vision",
      title: "Computer Vision",
      category: "Artificial Intelligence",
      description:
        "Explore image processing, object detection and visual recognition systems.",
      instructor: "Demo Instructor",
      level: "Advanced",
      totalLessons: 20,
      image:
        "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&auto=format&fit=crop&q=80"
    },

    {
      id: "java-programming",
      title: "Java Programming",
      category: "Programming",
      description:
        "Master object-oriented programming and develop powerful Java applications.",
      instructor: "Demo Instructor",
      level: "Intermediate",
      totalLessons: 16,
      image:
        "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800&auto=format&fit=crop&q=80"
    },

    {
      id: "big-data-analytics",
      title: "Big Data Analytics",
      category: "Data Science",
      description:
        "Learn how to process, analyze and extract insights from large datasets.",
      instructor: "Demo Instructor",
      level: "Advanced",
      totalLessons: 22,
      image:
        "https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?w=800&auto=format&fit=crop&q=80"
    },

    {
      id: "natural-language-processing",
      title: "Natural Language Processing",
      category: "Artificial Intelligence",
      description:
        "Build intelligent systems that understand and process human language.",
      instructor: "Demo Instructor",
      level: "Advanced",
      totalLessons: 18,
      image:
        "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80"
    }

  ];


  /* STORAGE */

  function getEnrollments() {

    try {

      const saved = JSON.parse(
        localStorage.getItem(storageKey) || "[]"
      );

      return Array.isArray(saved) ? saved : [];

    } catch {

      return [];

    }

  }

  /* ELEMENT HELPERS */

  function make(tag, className = "", text = "") {

    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text) {
      element.textContent = text;
    }

    return element;

  }

  function makeIcon(name) {

    const icon = document.createElement("i");

    icon.setAttribute("data-lucide", name);

    return icon;

  }

  /* ENROLL */

  function enrollCourse(course) {

    const enrolled = getEnrollments();

    if (enrolled.some(item => item.id === course.id)) {
      return;
    }

    const confirmed = window.confirm(
      `Enroll in ${course.title}?`
    );

    if (!confirmed) return;

    enrolled.push({

      ...course,

      progress: 0,

      lessons: `0 of ${course.totalLessons} lessons`,

      enrolledAt: new Date().toISOString()

    });

    try {

      localStorage.setItem(
        storageKey,
        JSON.stringify(enrolled)
      );

      feedback.textContent =
        `Successfully enrolled in ${course.title}! You can now find it in My Courses.`;

      feedback.dataset.status = "success";
      feedback.hidden = false;

      renderCourses();

    } catch {

      feedback.textContent =
        "Unable to save enrollment. Please try again.";

      feedback.dataset.status = "error";
      feedback.hidden = false;

    }

  }

  /* RENDER PUBLIC COURSES */

  function renderCourses() {

    const query = search.value.trim().toLowerCase();

    const enrolledIds = new Set(
      getEnrollments().map(course => course.id)
    );

    const filtered = publicCourses.filter(course => {

      const matchesSearch =
        `${course.title} ${course.category} ${course.instructor}`
          .toLowerCase()
          .includes(query);

      const matchesCategory =
        category.value === "all" ||
        course.category === category.value;

      const matchesLevel =
        level.value === "all" ||
        course.level === level.value;

      return matchesSearch &&
        matchesCategory &&
        matchesLevel;

    });

    grid.replaceChildren();

    count.textContent =
      `${filtered.length} ${filtered.length === 1 ? "course" : "courses"}`;

    empty.hidden = filtered.length > 0;

    const visibleCourses =
      filtered.slice(0, bcVisibleCount);

    bcLoadMoreWrapper.hidden =
      filtered.length === 0;

    bcLoadMoreButton.hidden =
      filtered.length <= bcPageSize;

    const bcAllVisible =
      visibleCourses.length >= filtered.length;

    bcLoadMoreButton.dataset.expanded =
      String(bcAllVisible);

    bcLoadMoreButton.innerHTML = bcAllVisible
      ? `Show Less <i data-lucide="chevron-up"></i>`
      : `Show More <i data-lucide="chevron-down"></i>`;

    bcShowingCount.textContent =
      `Showing ${visibleCourses.length} of ${filtered.length} courses`;

    visibleCourses.forEach(course => {

      const isEnrolled = enrolledIds.has(course.id);

      const card = make("article", "sd-course-card");

      const art = make("div", "sd-course-art");

      const image = make("img");

      image.src = course.image;
      image.alt = course.title;
      image.loading = "lazy";

      const badge = make(
        "span",
        "bc-public-badge",
        isEnrolled ? "Enrolled" : "Public Course"
      );

      art.append(image, badge);

      const body = make("div", "sd-course-body");

      const instructor = make(
        "div",
        "bc-course-instructor"
      );

      instructor.append(
        makeIcon("user-round"),
        make("span", "", course.instructor)
      );

      const meta = make("div", "bc-course-meta");

      const lessons = make("span");

      lessons.append(
        makeIcon("book-open"),
        document.createTextNode(
          `${course.totalLessons} Lessons`
        )
      );

      const difficulty = make("span");

      difficulty.append(
        makeIcon("chart-no-axes-column-increasing"),
        document.createTextNode(course.level)
      );

      meta.append(lessons, difficulty);

      const button = make(
        isEnrolled ? "a" : "button",
        "bc-enroll-btn",
        isEnrolled ? "Go to My Courses" : "Enroll Now"
      );

      if (isEnrolled) {

        button.href = "Student-courses.html";
        button.classList.add("is-enrolled");

        button.append(makeIcon("circle-check"));

      } else {

        button.type = "button";

        button.append(makeIcon("arrow-right"));

        button.addEventListener("click", () => {
          enrollCourse(course);
        });

      }

      body.append(

        make(
          "span",
          "sd-course-category",
          course.category
        ),

        make("h3", "", course.title),

        make("p", "", course.description),

        instructor,

        meta,

        button

      );

      card.append(art, body);

      grid.append(card);

    });

    window.lucide?.createIcons();

  }

  /* SEARCH AND FILTER EVENTS */

  function updatePublicCourses() {

    bcVisibleCount = bcPageSize;

    renderCourses();

  }

  search.addEventListener(
    "input",
    updatePublicCourses
  );

  category.addEventListener(
    "change",
    updatePublicCourses
  );

  level.addEventListener(
    "change",
    updatePublicCourses
  );

  bcLoadMoreButton.addEventListener(
    "click",
    () => {

      const isExpanded =
        bcLoadMoreButton.dataset.expanded === "true";

      bcVisibleCount = isExpanded
        ? bcPageSize
        : bcVisibleCount + bcPageSize;

      renderCourses();

    }
  );

  document.getElementById("bcReset")
    ?.addEventListener("click", () => {

      search.value = "";

      category.value = "all";

      level.value = "all";

      updatePublicCourses();

    });

  window.addEventListener("pageshow", renderCourses);

  renderCourses();

});



/* ==========================================
   STUDENT COURSE DETAILS
========================================== */

document.addEventListener("DOMContentLoaded", () => {

  if (!document.body.classList.contains(
    "course-details-page"
  )) return;

  const $ = id => document.getElementById(id);

  const courseId = new URLSearchParams(
    window.location.search
  ).get("courseId");

  let course = null;
  let partitions = [];
  let currentVideo = null;
  let selectedMaterial = null;
  let selectedPartition = null;

  const completedMaterials = new Set();

  const player = $("cdVideoPlayer");
  const dialog = $("cdAiDialog");

  function refreshIcons() {
    window.lucide?.createIcons();
  }

  function make(tag, className = "", text = "") {

    const element = document.createElement(tag);

    element.className = className;
    element.textContent = text;

    return element;

  }

  function icon(name) {

    const element = document.createElement("i");

    element.setAttribute("data-lucide", name);

    return element;

  }

  function button(className, iconName, text = "") {

    const element = make(
      "button",
      className
    );

    element.type = "button";

    element.append(icon(iconName));

    if (text) {
      element.append(
        document.createTextNode(text)
      );
    }

    return element;

  }

  /* ==========================================
     DEMO COURSE MATERIALS
  ========================================== */


  function getCoursePartitions(course) {

    if (
      Array.isArray(course.partitions) &&
      course.partitions.length > 0
    ) {
      return course.partitions;
    }

    const demoVideos = [

      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",

      "https://media.w3.org/2010/05/bunny/trailer.mp4",

      "https://media.w3.org/2010/05/sintel/trailer.mp4"

    ];

    const demoPdf =
      "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

    const topics = [
      "Introduction",
      "Core Concepts",
      "Advanced Topics"
    ];

    return topics.map((topic, index) => {

      const number = index + 1;

      return {

        id: `part-${number}`,

        title: `Part ${number} — ${topic}`,

        materials: [

          {

            id: `video-${number}`,

            type: "video",

            title: `${topic} — Video Lecture`,

            description:
              `Demo video for ${course.title}`,

            url: demoVideos[index]

          },

          {

            id: `pdf-${number}`,

            type: "pdf",

            title:
              `Lecture ${number} — ${topic}.pdf`,

            description: "Demo PDF Document",

            url: demoPdf

          }

        ]

      };

    });

  }


  /* ==========================================
     COURSE INFORMATION
  ========================================== */

  function initialize() {

    const courses = window.eduStudentCourses ||
      JSON.parse(
        sessionStorage.getItem(
          "edusaas.course-details.courses"
        ) || "[]"
      );

    course = courses.find(
      item => String(item.id) === String(courseId)
    ) || null;

    if (!course) {

      $("cdCourseTitle").textContent =
        "Course not found";

      $("cdCourseDescription").textContent =
        "Please select a course from My Courses.";

      $("cdContentEmpty").hidden = false;

      refreshIcons();

      return;

    }

    partitions = getCoursePartitions(course);

    document.title =
      `${course.title} | EduSaaS`;

    $("cdCourseTitle").textContent =
      course.title;

    $("cdCourseDescription").textContent =
      course.description;

    $("cdInstructor").textContent =
      course.instructor || "Course Instructor";

    $("cdPartCount").textContent =
      `${partitions.length} Parts`;

    const total = getAllMaterials().length;

    $("cdMaterialCount").textContent =
      `${total} Materials`;

    $("cdContentCount").textContent =
      `${total} Materials`;

    loadProgress();

    renderPartitions();

    updateProgress();

    refreshIcons();

  }

  function getAllMaterials() {

    return partitions.flatMap(
      part => part.materials
    );

  }

  /* ==========================================
     COURSE PROGRESS
  ========================================== */

  function getProgressKey() {

    return "edusaas.course-material-progress." +
      courseId;

  }

  function loadProgress() {

    try {

      const saved = JSON.parse(
        localStorage.getItem(
          getProgressKey()
        ) || "[]"
      );

      const validIds = new Set(
        getAllMaterials().map(item => item.id)
      );

      if (Array.isArray(saved)) {

        saved.forEach(id => {

          if (validIds.has(id)) {
            completedMaterials.add(id);
          }

        });

      }

    } catch (error) {

      console.error(
        "Unable to load course progress:",
        error
      );

    }

  }

  function updateProgress() {

    const total = getAllMaterials().length;

    const completed =
      completedMaterials.size;

    const percent = total
      ? Math.round(completed / total * 100)
      : 0;

    $("cdProgressText").textContent =
      `${completed} of ${total} materials completed`;

    $("cdProgressPercent").textContent =
      `${percent}%`;

    $("cdProgressFill").style.width =
      `${percent}%`;

    $("cdProgressTrack").setAttribute(
      "aria-valuenow",
      String(percent)
    );

    if (currentVideo) {

      const isCompleted =
        completedMaterials.has(
          currentVideo.id
        );

      $("cdMarkComplete").disabled =
        isCompleted;

      $("cdMarkComplete").replaceChildren(
        icon("check-circle"),
        document.createTextNode(
          isCompleted
            ? "Completed"
            : "Mark as Complete"
        )
      );

    }

    refreshIcons();

  }

  function markCompleted(material) {

    completedMaterials.add(material.id);

    try {

      localStorage.setItem(
        getProgressKey(),
        JSON.stringify(
          [...completedMaterials]
        )
      );

    } catch (error) {

      console.error(error);

    }

    renderPartitions();

    updateProgress();

  }

  /* ==========================================
     VIDEO PLAYER
  ========================================== */

  function playVideo(material, part) {

    currentVideo = material;

    player.pause();

    player.src = material.url;

    player.hidden = false;

    $("cdVideoPlaceholder").hidden = true;

    $("cdVideoTitle").textContent =
      material.title;

    $("cdVideoDescription").textContent =
      material.description || "";

    $("cdCurrentPart").textContent =
      part.title;

    $("cdMarkComplete").disabled = false;

    player.load();

    player.play().catch(() => {

      // Student can use the native play button.

    });

    renderPartitions();

    updateProgress();

    player.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

  }

  $("cdInitialPlay")?.addEventListener("click", () => {

    for (const part of partitions) {

      const firstVideo = part.materials.find(
        material => material.type === "video"
      );

      if (firstVideo) {

        playVideo(firstVideo, part);

        return;

      }

    }

  });

  player.addEventListener("error", () => {

    $("cdVideoDescription").textContent =
      "This video is currently unavailable.";

    $("cdMarkComplete").disabled = true;

  });

  player.addEventListener("ended", () => {

    if (currentVideo) {
      markCompleted(currentVideo);
    }

  });

  $("cdMarkComplete").addEventListener(
    "click",
    () => {

      if (currentVideo) {
        markCompleted(currentVideo);
      }

    }
  );

  /* ==========================================
     RENDER COURSE MATERIALS
  ========================================== */

  const expandedParts = new Set(["part-1"]);

  function renderPartitions() {

    const container = $("cdPartitions");

    container.replaceChildren();

    $("cdContentEmpty").hidden =
      getAllMaterials().length > 0;

    partitions.forEach((part, index) => {

      const section = make(
        "article",
        "cd-partition"
      );

      const header = button(
        "cd-partition-header",
        "layers"
      );

      const partIcon = make(
        "span",
        "cd-partition-icon"
      );

      partIcon.append(icon("layers"));

      const info = make(
        "div",
        "cd-partition-info"
      );

      const completedCount =
        part.materials.filter(
          item => completedMaterials.has(item.id)
        ).length;

      info.append(

        make("strong", "", part.title),

        make(
          "small",
          "",
          `${part.materials.length} materials · ${completedCount} completed`
        )

      );

      const chevron = make(
        "span",
        "cd-partition-chevron"
      );

      chevron.append(icon("chevron-down"));

      header.replaceChildren(
        partIcon,
        info,
        chevron
      );

      const body = make(
        "div",
        "cd-partition-body"
      );

      body.id = `cdPartitionBody-${index}`;

      body.hidden =
        !expandedParts.has(part.id);

      header.setAttribute(
        "aria-expanded",
        String(!body.hidden)
      );

      header.setAttribute(
        "aria-controls",
        body.id
      );

      header.addEventListener("click", () => {

        body.hidden = !body.hidden;

        if (body.hidden) {
          expandedParts.delete(part.id);
        } else {
          expandedParts.add(part.id);
        }

        header.setAttribute(
          "aria-expanded",
          String(!body.hidden)
        );

      });

      part.materials.forEach(material => {

        body.append(
          createMaterialRow(material, part)
        );

      });

      section.append(header, body);

      container.append(section);

    });

    refreshIcons();

  }

  function createMaterialRow(material, part) {

    const isVideo =
      material.type === "video";

    const isPdf =
      material.type === "pdf";

    const row = make(
      "div",
      "cd-material-row"
    );

    if (currentVideo?.id === material.id) {
      row.classList.add("active");
    }

    const materialIcon = make(
      "span",
      "cd-material-icon " +
      (isVideo
        ? "cd-video-icon"
        : "cd-pdf-icon")
    );

    materialIcon.append(
      icon(
        isVideo
          ? "play-circle"
          : "file-text"
      )
    );

    const info = make(
      "div",
      "cd-material-info"
    );

    info.append(

      make(
        "strong",
        "",
        material.title
      ),

      make(
        "small",
        "",
        isVideo
          ? "Video Lecture"
          : isPdf
            ? "PDF Document"
            : "Course Material"
      )

    );

    const actions = make(
      "div",
      "cd-material-actions"
    );

    if (completedMaterials.has(material.id)) {

      const check = make(
        "span",
        "cd-completed-icon"
      );

      check.append(icon("check-circle"));

      actions.append(check);

    }

    if (isVideo) {

      const play = button(
        "cd-secondary-btn",
        "play",
        "Watch"
      );

      play.addEventListener("click", () => {

        playVideo(material, part);

      });

      actions.append(play);

    } else {

      if (isPdf) {

        const ai = button(
          "cd-ai-btn",
          "sparkles",
          "Summary"
        );

        ai.addEventListener("click", () => {

          openAiDialog(material, part);

        });

        actions.append(ai);

      }

      const open = make(
        "a",
        "cd-icon-btn"
      );

      open.href = material.url;

      open.target = "_blank";

      open.rel = "noopener noreferrer";

      open.title = "Open material";

      open.setAttribute(
        "aria-label",
        "Open material in new tab"
      );

      open.append(icon("external-link"));

      const download = make(
        "a",
        "cd-icon-btn"
      );

      download.href = material.url;

      download.download = material.title;

      download.title = "Download material";

      download.setAttribute(
        "aria-label",
        "Download material"
      );

      download.append(icon("download"));

      actions.append(open, download);

      if (!completedMaterials.has(material.id)) {

        const complete = button(
          "cd-icon-btn",
          "check"
        );

        complete.title = "Mark as complete";

        complete.setAttribute(
          "aria-label",
          "Mark material as complete"
        );

        complete.addEventListener("click", () => {

          markCompleted(material);

        });

        actions.append(complete);

      }

    }

    row.append(
      materialIcon,
      info,
      actions
    );

    return row;

  }

  /* ==========================================
     AI SUMMARIZATION POPUP
  ========================================== */

  function showAiState(state) {

    const states = {

      preferences: "cdAiPreferences",

      loading: "cdAiLoading",

      success: "cdAiSuccess",

      error: "cdAiError"

    };

    Object.entries(states).forEach(
      ([name, id]) => {

        $(id).hidden = name !== state;

      }
    );

    refreshIcons();

  }

  function openAiDialog(material, part) {

    selectedMaterial = material;

    selectedPartition = part;

    $("cdAiFileName").textContent =
      material.title;

    $("cdAiPartName").textContent =
      part.title;

    document.querySelector(
      'input[name="cdSummaryLength"][value="medium"]'
    ).checked = true;

    document.querySelector(
      'input[name="cdSummaryLanguage"][value="en"]'
    ).checked = true;

    showAiState("preferences");

    dialog.showModal();

  }

  $("cdCloseAiDialog").addEventListener(
    "click",
    () => dialog.close()
  );

  $("cdCancelAi").addEventListener(
    "click",
    () => dialog.close()
  );

  $("cdRetrySummary").addEventListener(
    "click",
    () => showAiState("preferences")
  );

  /* ==========================================
     GENERATE AI SUMMARY
  ========================================== */

  $("cdGenerateSummary").addEventListener(
    "click",
    async () => {

      if (!selectedMaterial) return;

      const length = document.querySelector(
        'input[name="cdSummaryLength"]:checked'
      ).value;

      const language = document.querySelector(
        'input[name="cdSummaryLanguage"]:checked'
      ).value;

      const request = {

        courseId: course.id,

        partitionId: selectedPartition.id,

        materialId: selectedMaterial.id,

        length,

        language

      };

      showAiState("loading");

      console.log(
        "AI Summary Request:",
        request
      );

      // Temporary until the AI API is connected.

      await new Promise(
        resolve => setTimeout(resolve, 800)
      );

      if (!dialog.open) return;

      $("cdAiErrorMessage").textContent =
        "The AI summarization service is not connected yet.";

      showAiState("error");

    }
  );

  /* ==========================================
     INITIALIZE PAGE
  ========================================== */

  eduLayoutReady
    .then(() => {
      initialize();
    })
    .catch(error => {
      console.error(
        "Unable to initialize course details:",
        error
      );
    });

});
