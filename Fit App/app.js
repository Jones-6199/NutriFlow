// NutriFlow - Pure JS single-file app logic
const LS_KEY = 'nutriflow_v1';

// initial structure
const defaultState = {
  settings: { calorieGoal: 2000, stepsGoal: 10000 },
  calories: [], // { id, name, amount, date }
  workouts: [], // { id, type, duration, calories, date }
  sleep: [], // { id, start, end, hours, date }
  hydration: [], // { id, amount, date }
  steps: [] // { id, name, amount, date }
};

let store = loadStore();

// DOM refs
const tabs = document.getElementById('tabs');
const pages = document.querySelectorAll('.page');
const resetAllBtn = document.getElementById('resetAll');

// nutrition UI
const calName = document.getElementById('calName');
const calAmount = document.getElementById('calAmount');
const addCalBtn = document.getElementById('addCalBtn');
const calGoal = document.getElementById('calGoal');
const updateGoalBtn = document.getElementById('updateGoalBtn');
const resetCaloriesBtn = document.getElementById('resetCaloriesBtn');

const calorieList = document.getElementById('calorieList');
const currentIntake = document.getElementById('currentIntake');
const currentIntakeBig = document.getElementById('currentIntakeBig');
const currentGoal = document.getElementById('currentGoal');
const remainingEl = document.getElementById('remaining');
const progressPercent = document.getElementById('progressPercent');
const percentText = document.getElementById('percentText');
const goalText = document.getElementById('goalText');
const ringFg = document.querySelector('.ring-fg');

// workouts UI
const workoutType = document.getElementById('workoutType');
const workoutDuration = document.getElementById('workoutDuration');
const workoutCalories = document.getElementById('workoutCalories');
const addWorkoutBtn = document.getElementById('addWorkoutBtn');
const workoutList = document.getElementById('workoutList');
const totalWorkouts = document.getElementById('totalWorkouts');
const totalMinutes = document.getElementById('totalMinutes');
const totalCalories = document.getElementById('totalCalories');

// hydration UI
const hydrationAmount = document.getElementById('hydrationAmount');
const addHydrationBtn = document.getElementById('addHydrationBtn');
const hydrationList = document.getElementById('hydrationList');

// sleep UI
const sleepStart = document.getElementById('sleepStart');
const sleepEnd = document.getElementById('sleepEnd');
const addSleepBtn = document.getElementById('addSleepBtn');
const sleepList = document.getElementById('sleepList');

// steps UI
const stepsName = document.getElementById('stepsName');
const stepsAmount = document.getElementById('stepsAmount');
const addStepsBtn = document.getElementById('addStepsBtn');
const stepsGoal = document.getElementById('stepsGoal');
const updateStepsGoalBtn = document.getElementById('updateStepsGoalBtn');
const resetStepsBtn = document.getElementById('resetStepsBtn');
const stepsList = document.getElementById('stepsList');
const currentSteps = document.getElementById('currentSteps');
const currentStepsBig = document.getElementById('currentStepsBig');
const currentStepsGoal = document.getElementById('currentStepsGoal');
const stepsRemaining = document.getElementById('stepsRemaining');
const stepsProgressPercent = document.getElementById('stepsProgressPercent');
const stepsPercentText = document.getElementById('stepsPercentText');
const stepsGoalText = document.getElementById('stepsGoalText');
const stepsRingFg = document.querySelector('.steps-ring-fg');

// Animation helpers
function animateNumber(element, start, end, duration = 800, suffix = '') {
  if (!element) return;
  const startTime = performance.now();
  const startVal = parseFloat(element.textContent) || start || 0;
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(startVal + (end - startVal) * easeOut);
    element.textContent = current + suffix;
    
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      element.textContent = end + suffix;
      element.classList.add('number-bounce');
      setTimeout(() => element.classList.remove('number-bounce'), 300);
    }
  }
  requestAnimationFrame(update);
}

function animateRing(ringElement, targetPercent, duration = 1000) {
  if (!ringElement) return;
  const circumference = 2 * Math.PI * 50;
  const startTime = performance.now();
  const currentDash = ringElement.getAttribute('stroke-dasharray') || '0 314';
  const currentFilled = parseFloat(currentDash.split(' ')[0]) / circumference;
  const targetFilled = Math.max(0, Math.min(1, targetPercent / 100));
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const filled = currentFilled + (targetFilled - currentFilled) * easeOut;
    const dash = `${Math.round(circumference * filled)} ${Math.round(circumference)}`;
    ringElement.setAttribute('stroke-dasharray', dash);
    
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      ringElement.setAttribute('stroke-dasharray', `${Math.round(circumference * targetFilled)} ${Math.round(circumference)}`);
      const progressRing = document.querySelector('.progress-ring');
      if (progressRing) {
        progressRing.classList.add('animate');
        setTimeout(() => progressRing.classList.remove('animate'), 900);
      }
    }
  }
  requestAnimationFrame(update);
}

function animateElement(element, animationClass, duration = 400) {
  if (!element) return;
  element.classList.add(animationClass);
  setTimeout(() => {
    element.classList.remove(animationClass);
  }, duration);
}

function staggerAnimation(elements, animationClass, delay = 50) {
  elements.forEach((el, index) => {
    setTimeout(() => {
      if (el) {
        el.classList.add(animationClass);
        setTimeout(() => el.classList.remove(animationClass), 400);
      }
    }, index * delay);
  });
}

// Store previous values for comparison
let prevValues = {
  totalCal: 0,
  remaining: 2000,
  percent: 0,
  goal: 2000,
  wCount: 0,
  minutes: 0,
  wCal: 0,
  totalSteps: 0,
  stepsRemaining: 10000,
  stepsPercent: 0,
  stepsGoal: 10000
};

// general
const updateUI = () => {
  // Add calculating animation
  const cards = document.querySelectorAll('.card');
  cards.forEach(card => card.classList.add('calculating'));
  
  setTimeout(() => {
    // calories summary
    const totalCal = store.calories.reduce((s,e)=> s + Number(e.amount), 0);
    const goal = Number(store.settings.calorieGoal || 2000);
    const remaining = Math.max(0, goal - totalCal);
    const percent = goal === 0 ? 0 : Math.min(100, Math.round((totalCal / goal) * 100));

    // Animate numbers with smooth transitions
    animateNumber(currentIntake, prevValues.totalCal, totalCal, 800);
    animateNumber(currentIntakeBig, prevValues.totalCal, totalCal, 800);
    animateNumber(currentGoal, prevValues.goal || goal, goal, 600);
    animateNumber(remainingEl, prevValues.remaining, remaining, 800);
    animateNumber(progressPercent, prevValues.percent, percent, 800, '%');
    animateNumber(document.getElementById('currentProgress'), prevValues.percent, percent, 800, '%');
    animateNumber(percentText, prevValues.percent, percent, 800, '%');
    
    goalText.textContent = `of ${goal} calories`;
    calGoal.value = goal;

    // Animate ring with smooth transition
    animateRing(ringFg, percent, 1200);

    // Update ring center with bounce effect
    const ringCenter = document.querySelector('.ring-center');
    if (ringCenter) {
      ringCenter.classList.add('ring-pulse');
      setTimeout(() => ringCenter.classList.remove('ring-pulse'), 600);
    }

    // Special milestone animations
    const progressRing = document.querySelector('.progress-ring');
    if (progressRing) {
      if (percent >= 100) {
        progressRing.classList.add('milestone-complete');
        setTimeout(() => progressRing.classList.remove('milestone-complete'), 1500);
      } else if (percent >= 75) {
        progressRing.classList.add('milestone-high');
        setTimeout(() => progressRing.classList.remove('milestone-high'), 1000);
      } else if (percent >= 50) {
        progressRing.classList.add('milestone-mid');
        setTimeout(() => progressRing.classList.remove('milestone-mid'), 800);
      }
    }

    // Animate pills
    const pills = document.querySelectorAll('.pill');
    staggerAnimation(pills, 'pill-glow', 100);

    // Update color based on progress
    if (ringFg) {
      const hue = percent > 75 ? 0 : percent > 50 ? 30 : 0;
      ringFg.style.filter = `drop-shadow(0 6px 14px rgba(226,66,63,${0.08 + percent/1000}))`;
    }

    // calorie list
    if (store.calories.length === 0) {
      calorieList.className = 'list-empty';
      calorieList.textContent = 'No calories logged yet.';
    } else {
      calorieList.className = '';
      calorieList.innerHTML = '';
      store.calories.forEach((e, index) => {
        const node = createEntryNode(e, 'calorie');
        node.style.opacity = '0';
        node.style.transform = 'translateY(-10px)';
        calorieList.appendChild(node);
        setTimeout(() => {
          node.style.transition = 'all 0.4s cubic-bezier(0.2, 0.9, 0.2, 1)';
          node.style.opacity = '1';
          node.style.transform = 'translateY(0)';
        }, index * 50);
      });
    }

    // workouts summary
    const wCount = store.workouts.length;
    const minutes = store.workouts.reduce((s,w)=> s + Number(w.duration), 0);
    const wCal = store.workouts.reduce((s,w)=> s + Number(w.calories), 0);
    
    animateNumber(totalWorkouts, prevValues.wCount, wCount, 600);
    animateNumber(totalMinutes, prevValues.minutes, minutes, 800);
    animateNumber(totalCalories, prevValues.wCal, wCal, 800);

    // Animate small cards
    const smallCards = document.querySelectorAll('.small');
    staggerAnimation(smallCards, 'card-slide', 80);

    // workouts list
    if (store.workouts.length === 0) {
      workoutList.className = 'list-empty';
      workoutList.textContent = 'No workouts logged yet. Add your first workout above!';
    } else {
      workoutList.className = '';
      workoutList.innerHTML = '';
      store.workouts.forEach((e, index) => {
        const node = createEntryNode(e, 'workout');
        node.style.opacity = '0';
        node.style.transform = 'translateX(-20px)';
        workoutList.appendChild(node);
        setTimeout(() => {
          node.style.transition = 'all 0.4s cubic-bezier(0.2, 0.9, 0.2, 1)';
          node.style.opacity = '1';
          node.style.transform = 'translateX(0)';
        }, index * 50);
      });
    }

    // hydration list
    if (store.hydration.length === 0) {
      hydrationList.className = 'list-empty';
      hydrationList.textContent = 'No hydration entries yet.';
    } else {
      hydrationList.className = '';
      hydrationList.innerHTML = '';
      store.hydration.forEach((e, index) => {
        const node = createEntryNode(e, 'hydration');
        node.style.opacity = '0';
        node.style.transform = 'scale(0.9)';
        hydrationList.appendChild(node);
        setTimeout(() => {
          node.style.transition = 'all 0.4s cubic-bezier(0.2, 0.9, 0.2, 1)';
          node.style.opacity = '1';
          node.style.transform = 'scale(1)';
        }, index * 50);
      });
    }

    // sleep list
    if (store.sleep.length === 0) {
      sleepList.className = 'list-empty';
      sleepList.textContent = 'No sleep entries yet.';
    } else {
      sleepList.className = '';
      sleepList.innerHTML = '';
      store.sleep.forEach((e, index) => {
        const node = createEntryNode(e, 'sleep');
        node.style.opacity = '0';
        node.style.transform = 'rotateX(-10deg)';
        sleepList.appendChild(node);
        setTimeout(() => {
          node.style.transition = 'all 0.4s cubic-bezier(0.2, 0.9, 0.2, 1)';
          node.style.opacity = '1';
          node.style.transform = 'rotateX(0deg)';
        }, index * 50);
      });
    }

    // steps summary
    const totalSteps = store.steps.reduce((s,e)=> s + Number(e.amount), 0);
    const stepsGoalVal = Number(store.settings.stepsGoal || 10000);
    const stepsRemainingVal = Math.max(0, stepsGoalVal - totalSteps);
    const stepsPercent = stepsGoalVal === 0 ? 0 : Math.min(100, Math.round((totalSteps / stepsGoalVal) * 100));

    // Animate steps numbers with smooth transitions
    if (currentSteps) animateNumber(currentSteps, prevValues.totalSteps, totalSteps, 800);
    if (currentStepsBig) animateNumber(currentStepsBig, prevValues.totalSteps, totalSteps, 800);
    if (currentStepsGoal) animateNumber(currentStepsGoal, prevValues.stepsGoal || stepsGoalVal, stepsGoalVal, 600);
    if (stepsRemaining) animateNumber(stepsRemaining, prevValues.stepsRemaining, stepsRemainingVal, 800);
    if (stepsProgressPercent) animateNumber(stepsProgressPercent, prevValues.stepsPercent, stepsPercent, 800, '%');
    if (document.getElementById('currentStepsProgress')) animateNumber(document.getElementById('currentStepsProgress'), prevValues.stepsPercent, stepsPercent, 800, '%');
    if (stepsPercentText) animateNumber(stepsPercentText, prevValues.stepsPercent, stepsPercent, 800, '%');
    if (stepsGoalText) stepsGoalText.textContent = `of ${stepsGoalVal} steps`;
    if (stepsGoal) stepsGoal.value = stepsGoalVal;

    // Animate steps ring with smooth transition
    if (stepsRingFg) {
      animateRing(stepsRingFg, stepsPercent, 1200);
    }

    // Update steps ring center with bounce effect
    const stepsRingCenter = document.querySelector('.steps-ring .ring-center');
    if (stepsRingCenter) {
      stepsRingCenter.classList.add('ring-pulse');
      setTimeout(() => stepsRingCenter.classList.remove('ring-pulse'), 600);
    }

    // Special milestone animations for steps
    const stepsProgressRing = document.querySelector('.steps-ring');
    if (stepsProgressRing) {
      if (stepsPercent >= 100) {
        stepsProgressRing.classList.add('milestone-complete');
        setTimeout(() => stepsProgressRing.classList.remove('milestone-complete'), 1500);
      } else if (stepsPercent >= 75) {
        stepsProgressRing.classList.add('milestone-high');
        setTimeout(() => stepsProgressRing.classList.remove('milestone-high'), 1000);
      } else if (stepsPercent >= 50) {
        stepsProgressRing.classList.add('milestone-mid');
        setTimeout(() => stepsProgressRing.classList.remove('milestone-mid'), 800);
      }
    }

    // Animate steps pills
    const stepsPills = document.querySelectorAll('.steps-pill');
    staggerAnimation(stepsPills, 'pill-glow', 100);

    // Animate steps small cards
    const stepsSmallCards = document.querySelectorAll('.steps-small');
    staggerAnimation(stepsSmallCards, 'card-slide', 80);

    // steps list
    if (store.steps.length === 0) {
      if (stepsList) {
        stepsList.className = 'list-empty';
        stepsList.textContent = 'No steps logged yet. Add your first steps above!';
      }
    } else {
      if (stepsList) {
        stepsList.className = '';
        stepsList.innerHTML = '';
        store.steps.forEach((e, index) => {
          const node = createEntryNode(e, 'steps');
          node.style.opacity = '0';
          node.style.transform = 'translateY(-10px)';
          stepsList.appendChild(node);
          setTimeout(() => {
            node.style.transition = 'all 0.4s cubic-bezier(0.2, 0.9, 0.2, 1)';
            node.style.opacity = '1';
            node.style.transform = 'translateY(0)';
          }, index * 50);
        });
      }
    }

    // Update previous values
    prevValues = {
      totalCal,
      remaining,
      percent,
      goal: goal,
      wCount,
      minutes,
      wCal,
      totalSteps,
      stepsRemaining: stepsRemainingVal,
      stepsPercent,
      stepsGoal: stepsGoalVal
    };

    // Remove calculating animation
    setTimeout(() => {
      cards.forEach(card => card.classList.remove('calculating'));
    }, 300);

    saveStore();
  }, 50);
};

// helpers
function uid() { return Math.random().toString(36).slice(2,9); }
function saveStore(){ localStorage.setItem(LS_KEY, JSON.stringify(store)); }
function loadStore(){
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : defaultState;
  } catch(e) { return defaultState; }
}

function createEntryNode(item, type){
  const entry = document.createElement('div');
  entry.className = 'entry entry-animate';
  const left = document.createElement('div');
  left.className = 'meta';

  if(type === 'calorie'){
    left.innerHTML = `<div><strong>${item.name}</strong><div style="font-size:12px;color:var(--muted)">${new Date(item.date).toLocaleString()}</div></div>`;
    const right = document.createElement('div');
    right.innerHTML = `<div style="text-align:right"><strong>${item.amount} cal</strong><div style="font-size:12px;color:var(--muted)"> </div></div>`;
    const btns = createCRUDButtons(item.id, type);
    entry.appendChild(left); entry.appendChild(right); entry.appendChild(btns);
  } else if(type === 'workout'){
    left.innerHTML = `<div><strong>${item.type}</strong><div style="font-size:12px;color:var(--muted)">${new Date(item.date).toLocaleString()}</div></div>`;
    const right = document.createElement('div');
    right.innerHTML = `<div style="text-align:right"><strong>${item.duration} min</strong><div style="font-size:12px;color:var(--muted)">${item.calories} cal</div></div>`;
    const btns = createCRUDButtons(item.id, type);
    entry.appendChild(left); entry.appendChild(right); entry.appendChild(btns);
  } else if(type === 'hydration'){
    left.innerHTML = `<div><strong>${item.amount} ml</strong><div style="font-size:12px;color:var(--muted)">${new Date(item.date).toLocaleString()}</div></div>`;
    const btns = createCRUDButtons(item.id, type);
    entry.appendChild(left); entry.appendChild(btns);
  } else if(type === 'sleep'){
    left.innerHTML = `<div><strong>${Number(item.hours).toFixed(2)} hrs</strong><div style="font-size:12px;color:var(--muted)">${new Date(item.start).toLocaleString()} → ${new Date(item.end).toLocaleString()}</div></div>`;
    const btns = createCRUDButtons(item.id, type);
    entry.appendChild(left); entry.appendChild(btns);
  } else if(type === 'steps'){
    left.innerHTML = `<div><strong>${item.name}</strong><div style="font-size:12px;color:var(--muted)">${new Date(item.date).toLocaleString()}</div></div>`;
    const right = document.createElement('div');
    right.innerHTML = `<div style="text-align:right"><strong>${item.amount} steps</strong><div style="font-size:12px;color:var(--muted)"> </div></div>`;
    const btns = createCRUDButtons(item.id, type);
    entry.appendChild(left); entry.appendChild(right); entry.appendChild(btns);
  }

  return entry;
}

function createCRUDButtons(id, type){
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.gap = '8px';
  // edit
  const edit = document.createElement('button');
  edit.title = 'Edit';
  edit.innerText = '✎';
  edit.addEventListener('click', ()=> openEditDialog(id, type));
  // delete
  const del = document.createElement('button');
  del.title = 'Delete';
  del.innerText = '🗑';
  del.addEventListener('click', ()=> {
    if(!confirm('Are you sure?')) return;
    if(type === 'calorie') store.calories = store.calories.filter(c=> c.id !== id);
    if(type === 'workout') store.workouts = store.workouts.filter(w=> w.id !== id);
    if(type === 'hydration') store.hydration = store.hydration.filter(h=> h.id !== id);
    if(type === 'sleep') store.sleep = store.sleep.filter(s=> s.id !== id);
    if(type === 'steps') store.steps = store.steps.filter(s=> s.id !== id);
    updateUI();
  });
  wrap.appendChild(edit); wrap.appendChild(del);
  return wrap;
}

// edit dialog (simple prompt-based)
function openEditDialog(id, type){
  if(type === 'calorie'){
    const item = store.calories.find(c=> c.id === id);
    if(!item) return;
    const newName = prompt('Name', item.name) || item.name;
    const newAmount = prompt('Amount (cal)', item.amount);
    if(newAmount === null) return;
    item.name = newName;
    item.amount = Number(newAmount);
  } else if(type === 'workout'){
    const item = store.workouts.find(w=> w.id === id);
    if(!item) return;
    const t = prompt('Type', item.type) || item.type;
    const dur = prompt('Duration (minutes)', item.duration);
    const cal = prompt('Calories burned', item.calories);
    if(dur === null || cal === null) return;
    item.type = t; item.duration = Number(dur); item.calories = Number(cal);
  } else if(type === 'hydration'){
    const item = store.hydration.find(h=> h.id === id);
    if(!item) return;
    const amt = prompt('Amount (ml)', item.amount);
    if(amt === null) return;
    item.amount = Number(amt);
  } else if(type === 'sleep'){
    const item = store.sleep.find(s=> s.id === id);
    if(!item) return;
    const start = prompt('Start datetime (YYYY-MM-DDTHH:MM)', item.start.slice(0,16));
    const end = prompt('End datetime (YYYY-MM-DDTHH:MM)', item.end.slice(0,16));
    if(!start || !end) return;
    const sDate = new Date(start);
    const eDate = new Date(end);
    item.start = sDate.toISOString();
    item.end = eDate.toISOString();
    item.hours = Math.max(0, (eDate - sDate) / (1000*60*60));
  } else if(type === 'steps'){
    const item = store.steps.find(s=> s.id === id);
    if(!item) return;
    const newName = prompt('Name', item.name) || item.name;
    const newAmount = prompt('Amount (steps)', item.amount);
    if(newAmount === null) return;
    item.name = newName;
    item.amount = Number(newAmount);
  }
  updateUI();
}

// actions
addCalBtn.addEventListener('click', ()=>{
  const name = (calName.value || 'Meal').trim();
  const amount = Number(calAmount.value || 0);
  if(!amount || amount <= 0){ alert('Enter a valid calorie amount'); return; }
  store.calories.unshift({ id: uid(), name, amount, date: new Date().toISOString() });
  calName.value = '';
  calAmount.value = '';
  updateUI();
});

updateGoalBtn.addEventListener('click', ()=>{
  const val = Number(calGoal.value);
  if(isNaN(val) || val < 0){ alert('Enter a valid goal'); return; }
  store.settings.calorieGoal = val;
  updateUI();
});

resetCaloriesBtn.addEventListener('click', ()=>{
  if(!confirm('Reset all consumed calories?')) return;
  store.calories = [];
  updateUI();
});

// workouts
addWorkoutBtn.addEventListener('click', ()=>{
  const type = workoutType.value || workoutType.options[workoutType.selectedIndex].text;
  const dur = Number(workoutDuration.value || 0);
  const cal = Number(workoutCalories.value || 0);
  if(!type || !dur || dur <= 0){ alert('Enter workout type and duration'); return; }
  store.workouts.unshift({ id: uid(), type, duration: dur, calories: cal, date: new Date().toISOString() });
  workoutType.selectedIndex = 0;
  workoutDuration.value = 30;
  workoutCalories.value = 250;
  updateUI();
});

// hydration
addHydrationBtn.addEventListener('click', ()=>{
  const amt = Number(hydrationAmount.value || 0);
  if(!amt || amt <= 0){ alert('Enter amount in ml'); return; }
  store.hydration.unshift({ id: uid(), amount: amt, date: new Date().toISOString() });
  hydrationAmount.value = '';
  updateUI();
});

// sleep
addSleepBtn.addEventListener('click', ()=>{
  const s = sleepStart.value;
  const e = sleepEnd.value;
  if(!s || !e){ alert('Enter start and end times'); return; }
  const sd = new Date(s); const ed = new Date(e);
  if(isNaN(sd) || isNaN(ed) || ed <= sd){ alert('Invalid times'); return; }
  const hours = (ed - sd) / (1000*60*60);
  store.sleep.unshift({ id: uid(), start: sd.toISOString(), end: ed.toISOString(), hours, date: sd.toISOString() });
  sleepStart.value = '';
  sleepEnd.value = '';
  updateUI();
});

// steps
if (addStepsBtn) {
  addStepsBtn.addEventListener('click', ()=>{
    const name = (stepsName.value || 'Walk').trim();
    const amount = Number(stepsAmount.value || 0);
    if(!amount || amount <= 0){ alert('Enter a valid step amount'); return; }
    store.steps.unshift({ id: uid(), name, amount, date: new Date().toISOString() });
    stepsName.value = '';
    stepsAmount.value = '';
    updateUI();
  });
}

if (updateStepsGoalBtn) {
  updateStepsGoalBtn.addEventListener('click', ()=>{
    const val = Number(stepsGoal.value);
    if(isNaN(val) || val < 0){ alert('Enter a valid goal'); return; }
    store.settings.stepsGoal = val;
    updateUI();
  });
}

if (resetStepsBtn) {
  resetStepsBtn.addEventListener('click', ()=>{
    if(!confirm('Reset all logged steps?')) return;
    store.steps = [];
    updateUI();
  });
}

// reset all
resetAllBtn.addEventListener('click', ()=>{
  if(!confirm('This will clear all NutriFlow data from this browser. Continue?')) return;
  store = JSON.parse(JSON.stringify(defaultState));
  saveStore();
  updateUI();
});

// tabs
tabs.addEventListener('click', (e)=>{
  const b = e.target.closest('button[data-tab]');
  if(!b) return;
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  b.classList.add('active');
  const target = b.getAttribute('data-tab');
  pages.forEach(p=> p.id === target ? p.classList.remove('hidden') : p.classList.add('hidden'));
});

// basic data loading at start
updateUI();
