'use strict';

const form = document.querySelector('.form');
const containerWorkouts = document.querySelector('.workouts');
const inputType = document.querySelector('.form__input--type');
const inputDistance = document.querySelector('.form__input--distance');
const inputDuration = document.querySelector('.form__input--duration');
const inputCadence = document.querySelector('.form__input--cadence');
const inputElevation = document.querySelector('.form__input--elevation');
let buttonWorkout;
class Workouts {
  id = (Date.now() + ' ').slice(-10);
  date = new Date();
  clicks = 0;
  constructor(coords, distance, duration) {
    this.coords = coords;
    this.distance = distance;
    this.duration = duration;
  }
  _setDescription() {
    // prettier-ignore
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    this.description = `${this.type[0].toUpperCase()}${this.type.slice(1)} on ${months[this.date.getMonth()]} ${this.date.getDate()}`;
  }
  click() {
    this.clicks++;
  }
}

class Running extends Workouts {
  type = 'running';
  constructor(coords, duration, distance, cadence) {
    super(coords, duration, distance);
    this.cadence = cadence;
    this.calcPace();
    this._setDescription();
  }
  calcPace() {
    this.pace = this.duration / this.distance;
    return this.pace;
  }
}
class Cycling extends Workouts {
  type = 'cycling';
  constructor(coords, duration, distance, eleveationGain) {
    super(coords, duration, distance);
    this.eleveationGain = eleveationGain;
    this.calcSpeed();
    this._setDescription();
  }
  calcSpeed() {
    this.speed = this.distance / (this.duration / 60);
    return this.speed;
  }
}

class App {
  #map;
  #mapEvent;
  #mapZoomLevel = 13;
  #workouts = [];
  constructor() {
    this._getPosition();
    this._getLocalStorage();
    form.addEventListener('submit', this._newWorkout.bind(this));
    inputType.addEventListener('change', this._toggleElevationField);
    containerWorkouts.addEventListener('click', this._moveOnMarker.bind(this));
  }
  _getPosition() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        this._loadMap.bind(this),
        function () {
          alert('Cannot determine your location');
        },
      );
    }
  }
  _loadMap(position) {
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    // console.log(longitude);
    // console.log(
    //   `https://www.google.com/maps/@${latitude},${longitude},15z?entry=ttu&g_ep=EgoyMDI1MTIwOS4wIKXMDSoASAFQAw%3D%3D`,
    // );
    const coords = [latitude, longitude];
    // leaflet library map , "map" in refrence to the id from the html element you want the map to show on
    // coords: coordinate ,"13" zoom level
    this.#map = L.map('map').setView(coords, 13);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this.#map);

    this.#map.on('click', this._showForm.bind(this));
    this.#workouts.forEach(work => this._renderWorkoutOnMap(work));
  }
  _showForm(mapE) {
    this.#mapEvent = mapE;
    //Allows user to start typing immediately
    inputDistance.focus();
    form.classList.remove('hidden');
    // console.log(mapE);
  }
  _hideForm() {
    // prettier ignore
    inputDistance.value =
      inputCadence.value =
      inputDuration.value =
      inputElevation.value =
        '';
    form.style.display = 'none';
    form.classList.add('hidden');
    setTimeout(() => (form.style.display = 'grid'), 1000);
  }
  _toggleElevationField() {
    inputCadence.closest('.form__row').classList.toggle('form__row--hidden');
    inputElevation.closest('.form__row').classList.toggle('form__row--hidden');
  }
  _newWorkout(e) {
    const { lat, lng } = this.#mapEvent.latlng; //destructing object
    e.preventDefault();
    //Helper function
    const validInput = (...input) => input.every(inp => Number.isFinite(inp));
    const isPositiveNum = (...input) => input.every(inp => inp > 0);

    const type = inputType.value;
    const distance = +inputDistance.value;
    const duration = +inputDuration.value;
    let workout;
    //Guard clause
    if (type === 'running') {
      const cadence = +inputCadence.value;
      if (
        !validInput(distance, duration, cadence) ||
        !isPositiveNum(distance, duration, cadence)
      )
        return alert('All inputs are to be positive');
      workout = new Running([lat, lng], distance, duration, cadence);
      this._renderWorkoutOnMap(workout);
    }
    if (type === 'cycling') {
      const elevation = +inputElevation.value;
      if (
        !validInput(distance, duration, elevation) ||
        !isPositiveNum(distance, duration)
      )
        return alert('All inputs are to be positive');

      workout = new Cycling([lat, lng], distance, duration, elevation);
      this._renderWorkoutOnMap(workout);
    }
    this.#workouts.push(workout);

    this._renderWorkout(workout);
    this._hideForm();

    this._setLocalStorage();
  }

  _renderWorkout(workout) {
    let html = ` 
      <li class="workout workout--${workout.type}" data-id="${workout.id}">
          <h2 class="workout__title">${workout.description}</h2>
          <div class="workout__details">
            <span class="workout__icon">${workout.type === 'running' ? '🏃' : '🚴'}</span>
            <span class="workout__value">${workout.distance}</span>
            <span class="workout__unit">km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⏱</span>
            <span class="workout__value">${workout.duration}</span>
            <span class="workout__unit">min</span>
          </div>

    `;
    if (workout.type === 'running') {
      html += `
                <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.pace.toFixed(1)}</span>
            <span class="workout__unit">min/km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">🦶🏼</span>
            <span class="workout__value">${workout.cadence}</span>
            <span class="workout__unit">spm</span>
          </div>
                <div class="btn-cont">
            <button class="btn btn-edit">Edit</button>
            <button class=" btn btn-del">Delete</button>
          </div>
        </li>`;
    }
    if (workout.type === 'cycling') {
      html += `
                 <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.speed.toFixed(1)}</span>
            <span class="workout__unit">km/h</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⛰</span>
            <span class="workout__value">${workout.eleveationGain}</span>
            <span class="workout__unit">m</span>
          </div>
           <div class="btn-cont">
            <button class="btn btn-edit">Edit</button>
            <button class=" btn btn-del">Delete</button>
          </div>
        </li>`;
    }
    form.insertAdjacentHTML('afterend', html);
    buttonWorkout = document.querySelectorAll('.btn-cont');
    this._btnWorkout();
  }
  _renderWorkoutOnMap(workout) {
    L.marker(workout.coords)
      .addTo(this.#map)
      .bindPopup(
        L.popup({
          maxWidth: 250,
          minWidth: 100,
          autoClose: false,
          closeOnClick: false,
          className: `${workout.type}-popup`,
        }),
      )
      .setPopupContent(
        `${workout.type === 'running' ? '🏃' : '🚴'} ${workout.description}`,
      )
      .openPopup();
  }
  _moveOnMarker(e) {
    const workoutEl = e.target.closest('.workout');
    //GUARD CLAUSE
    if (!workoutEl) return;
    const workout = this.#workouts.find(
      work => work.id === workoutEl.dataset.id,
    );

    this.#map.setView(workout.coords, this.#mapZoomLevel, {
      animate: true,
      pane: {
        duration: 1,
      },
    });

    workout.click();
    //  console.log(workout)
  }
  _setLocalStorage() {
    //Access local storage api
    localStorage.setItem('workouts', JSON.stringify(this.#workouts));
  }
  _getLocalStorage() {
    let data = localStorage.getItem('workouts');
    if (!data) return;
    this.#workouts = JSON.parse(data);
    this.#workouts.forEach(work => {
      this._renderWorkout(work);
      work.__proto__ = Workouts.prototype;
      // console.log(work.__proto__)
    });
  }
  reset() {
    localStorage.removeItem('workouts');
    location.reload();
  }
  _btnWorkout() {
    let index;
    let workoutEdit;
    let indexDel;
    buttonWorkout.forEach(btn =>
      btn.addEventListener('click', function (e) {
        if (e.target.classList.contains('btn-edit')) {
          console.log(e.target.closest('.workout').dataset.id);
          index = app.#workouts.findIndex(
            workout => workout.id == e.target.closest('.workout').dataset.id,
          );
          workoutEdit = app.#workouts[index];
          app._showForm();
          if (workoutEdit.type == 'cycling') {
            inputType.value = workoutEdit.type;
            app._toggleElevationField();
          }
          //           inputDistance.value = workoutEdit.distance;
          //           inputDuration.value = workoutEdit.duration;
          // workoutEdit.cadence? inputCadence.value = workoutEdit.cadence : inputElevation.value = workoutEdit.eleveationGain

          form.addEventListener('submit', function (e) {
            e.preventDefault();
            let typeEd, distanceEd, durationEd, cadenceEd, elevationEd;
            typeEd = inputType.value;
            distanceEd = inputDistance.value;
            durationEd = inputDuration.value;
            cadenceEd = inputCadence.value;
            elevationEd = inputElevation.value;
            workoutEdit.distance = inputDistance.value;
            workoutEdit.duration = inputDuration.value;
            workoutEdit.type = inputType.value;
            if (workoutEdit.type == 'running') {
              workoutEdit.cadence = inputCadence.value;
              workoutEdit.pace =
                workoutEdit.distance / (workoutEdit.duration / 60);
            }
            if (workoutEdit.type == 'cycling') {
              workoutEdit.eleveationGain = inputElevation.value;
              workoutEdit.speed =
                workoutEdit.distance / (workoutEdit.duration / 60);
            }
            app.#workouts[index] = workoutEdit;
            console.log(app.#workouts[index]);

            let html = `<h2 class="workout__title">${workoutEdit.description}</h2>
           <div class="workout__details">
             <span class="workout__icon">${typeEd.toLowerCase() === 'running' ? '🏃' : '🚴'}</span>
             <span class="workout__value">${distanceEd}</span>
             <span class="workout__unit">km</span>
           </div>
           <div class="workout__details">
             <span class="workout__icon">⏱</span>
             <span class="workout__value">${durationEd}</span>
             <span class="workout__unit">min</span>
           </div>
  
     `;
            if (typeEd.toLowerCase() === 'running') {
              html += `
                 <div class="workout__details">
             <span class="workout__icon">⚡️</span>
             <span class="workout__value">${workoutEdit.pace.toFixed(1)}</span>
             <span class="workout__unit">min/km</span>
           </div>
           <div class="workout__details">
             <span class="workout__icon">🦶🏼</span>
             <span class="workout__value">${cadenceEd}</span>
             <span class="workout__unit">spm</span>
           </div>
                 <div class="btn-cont">
             <button class="btn btn-edit">Edit</button>
             <button class=" btn btn-del">Delete</button>
           </div>
         </li>`;
            }
            //  if (typeEd.toLowerCase() === 'cycling') {
            //      html += `
            //                 <div class="workout__details">
            //            <span class="workout__icon">⚡️</span>
            //            <span class="workout__value">${workoutEdit.speed.toFixed(1)}</span>
            //            <span class="workout__unit">km/h</span>
            //        </div>
            //        <div class="workout__details">
            //          <span class="workout__icon">⛰</span>
            //          <span class="workout__value">${elevationEd}</span>
            //          <span class="workout__unit">m</span>
            //        </div>
            //         <div class="btn-cont">
            //          <button class="btn btn-edit">Edit</button>
            //          <button class=" btn btn-del">Delete</button>
            //        </div>`
            //       }
            console.log(workoutEdit);
            document.querySelectorAll('.workout')[index].textContent = html;
            console.log(document.querySelectorAll('.workout')[index].innerHTML);

            app._hideForm();
            app.reset();
            localStorage.setItem('workouts', JSON.stringify(app.#workouts));
          });
        }
        if (e.target.classList.contains('btn-del')) {
          console.log(e.target.closest('.workout').dataset.id);
          indexDel = app.#workouts.findIndex(
            workout => workout.id == e.target.closest('.workout').dataset.id,
          );
          L.marker(app.#workouts[indexDel].coords).remove()
          console.log(indexDel);
          app.#workouts.splice(index, 1);
          console.log(app.#workouts);
          app.reset();
          localStorage.setItem('workouts', JSON.stringify(app.#workouts));
          app._getLocalStorage();
        }
      }),
    );
  }
}
const app = new App();
// app._btnWorkout()
