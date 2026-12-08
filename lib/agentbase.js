(function() {
  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

  // Creates the namespace ABM.

  // Note here `this` or `@` == window due to coffeescript wrapper call.

  // Thus @ABM is placed in the global scope.

  // Plain ABM is set for running tests on the command-line.

  var ABM, array, arrayPush, base1, name, ref, u,
    hasProp = {}.hasOwnProperty,
    indexOf = [].indexOf;

  this.ABM = ABM = {};

  // ABM.util contains the general utilities for the project.

  // Note: Within util `@` referrs to ABM.util, *not* the global name
  // space as above.

  // Alias: u is an alias for ABM.util within the agentscript module (not
  // outside)

  //      u.clearContext(context) is equivalent to
  //      ABM.util.clearContext(context)

  // Extended with ABM.util.array.

  // @mixin # for codo doc generator
  ABM.util = {
    // ### Language extensions

    // Shortcut for throwing an error.  Good for debugging:

    //     error("wtf? foo=#{foo}") if fooProblem

    error: function(string) {
      throw new Error(string);
    },
    // Two max/min int numbers. One for 2^53, largest int in float64,
    // other for bitwise ops which are 32 bit. See
    // [discussion](http://goo.gl/WpAzT)

    MaxINT: Math.pow(2, 53),
    MinINT: -Math.pow(2, 53), // -@MaxINT fails, @ not defined yet
    MaxINT32: 0 | 0x7fffffff,
    MinINT32: 0 | 0x80000000,
    // Good replacements for Javascript's badly broken`typeof` and
    // `instanceof` See [underscore.coffee](http://goo.gl/L0umK)

    // TODO fix: Array.isArray or (object) ->
    isObject: function(object) {
      return !!(object && (typeof object === "object"));
    },
    isArray: function(object) {
      return !!(object && object.concat && object.unshift && !object.callee);
    },
    isFunction: function(object) {
      return !!(object && object.constructor && object.call && object.apply);
    },
    isString: function(object) {
      return !!(object === '' || (object && object.charCodeAt && object.substr));
    },
    isNumber: function(object) {
      return !!(typeof object === "number");
    },
    isInteger: function(object) {
      return !!(this.isNumber(object) && object % 1 === 0);
    },
    isBoolean: function(object) {
      return !!(typeof object === "boolean");
    },
    // ### Numeric operations

    // Replace Math.random with a simple seedable generator.
    // See [StackOverflow](http://goo.gl/FafN3z).

    randomSeed: function(seed = 123456) {
      return Math.random = function() {
        var x;
        x = Math.sin(seed++) * 10000;
        return x - Math.floor(x);
      };
    },
    // Return random int in [0, max) or [min, max).

    randomInt: function(minmax = 2, max = null) {
      return Math.floor(this.randomFloat(minmax, max));
    },
    // Return float in [0, max) or [min, max) or [-r / 2, r / 2).

    randomFloat: function(minmax = 1, max = null) {
      var min;
      if (max === null) {
        max = minmax;
        min = 0;
      } else {
        min = minmax;
      }
      return min + Math.random() * (max - min);
    },
    // Return float Gaussian normal with given mean, std deviation.

    randomNormal: function(mean = 0.0, standardDeviation = 1.0) { // Box-Muller
      var normal;
      // Both random numbers are in the (0, 1] range (is why there's 1.0 - random)
      normal = Math.sqrt(-2.0 * Math.log(1.0 - Math.random())) * Math.cos(2.0 * Math.PI * Math.random());
      return normal * standardDeviation + mean;
    },
    randomCentered: function(r) {
      return this.randomFloat(-r / 2, r / 2);
    },
    onceEvery: function(number = 100) {
      return this.randomInt(number) === 1;
    },
    // Return log number where base is 10, base, e respectively.

    // Note: ln: (n) -> Math.log number .. i.e. JS's log is log base e.

    log10: function(number) {
      return Math.log(number) / Math.LN10;
    },
    log2: function(number) {
      return this.logN(number, 2);
    },
    logN: function(number, base) {
      return Math.log(number) / Math.log(base);
    },
    // Return true [modulo](http://goo.gl/spr24), % is remainder, not mod.

    mod: function(number, moduloOf) {
      return ((number % moduloOf) + moduloOf) % moduloOf;
    },
    // Return number to be between min, max via modulo.

    wrap: function(number, min, max) {
      return min + this.mod(number - min, max - min);
    },
    // Return number to be between min, max via clamping with min/max.

    clamp: function(number, min, max) {
      return Math.max(Math.min(number, max), min);
    },
    // Return sign of a number as +/- 1.

    sign: function(number) {
      if (number < 0) {
        return -1;
      } else {
        return 1;
      }
    },
    // ### Angle operations

    // Return little/big endian-ness of hardware.

    // See Mozilla pixel [manipulation article](http://goo.gl/Lxliq).

    isLittleEndian: function() {
      var d32;
      // convert 1-int array to typed array
      d32 = new Uint32Array([0x01020304]);
      // return true if byte order reversed
      return (new Uint8ClampedArray(d32.buffer))[0] === 4;
    },
    // Convert between degrees and radians. We/Math package use radians.

    degreesToRadians: function(degrees) {
      return degrees * Math.PI / 180;
    },
    radiansToDegrees: function(radians) {
      return radians * 180 / Math.PI;
    },
    // Return angle in (-pi, pi] that added to rad2 = rad1.

    // See NetLogo's [subtract-headings](http://goo.gl/CjoHuV) for
    // explanation.

    substractRadians: function(radians1, radians2) {
      var PI, angle;
      angle = radians1 - radians2;
      PI = Math.PI;
      if (angle <= -PI) {
        angle += 2 * PI;
      }
      if (angle > PI) {
        angle -= 2 * PI;
      }
      return angle;
    },
    // ### Object operations

    // Return object's own key or variable values.

    ownKeys: function(object) {
      var key, value;
      return ABM.Array.from((function() {
        var results;
        results = [];
        for (key in object) {
          if (!hasProp.call(object, key)) continue;
          value = object[key];
          results.push(key);
        }
        return results;
      })());
    },
    ownVariableKeys: function(object) {
      var key, value;
      return ABM.Array.from((function() {
        var results;
        results = [];
        for (key in object) {
          if (!hasProp.call(object, key)) continue;
          value = object[key];
          if (!this.isFunction(value)) {
            results.push(key);
          }
        }
        return results;
      }).call(this));
    },
    ownValues: function(object) {
      var key, value;
      return ABM.Array.from((function() {
        var results;
        results = [];
        for (key in object) {
          if (!hasProp.call(object, key)) continue;
          value = object[key];
          results.push(value);
        }
        return results;
      })());
    },
    // ### Hash operations

    // Returns a new hash that merges two hashes. Second object overrides first.

    // Shallow. So does not deal with nested hashes.

    merge: function(first, second) {
      var hash, key, value;
      hash = {};
      for (key in first) {
        if (!hasProp.call(first, key)) continue;
        value = first[key];
        hash[key] = value;
      }
      for (key in second) {
        if (!hasProp.call(second, key)) continue;
        value = second[key];
        hash[key] = value;
      }
      return hash;
    },
    // Adds up integers set as hash elements

    // Shallow, and needs only integers.

    addUp: function(first, second) {
      var hash, key, value;
      hash = {};
      for (key in first) {
        if (!hasProp.call(first, key)) continue;
        value = first[key];
        hash[key] = value;
      }
      for (key in second) {
        if (!hasProp.call(second, key)) continue;
        value = second[key];
        if (hash[key] !== void 0) {
          hash[key] += value;
        } else {
          hash[key] = value;
        }
      }
      return hash;
    },
    // Turns an array, into a hash with the array values as keys, and
    // numbers as values. So ["first", "second"] -> {"first": 1, "second": 2}

    // Usefull for settings.

    indexHash: function(array) {
      var hash, i, k, key, len;
      hash = {};
      i = 0;
      for (k = 0, len = array.length; k < len; k++) {
        key = array[k];
        hash[key] = i++;
      }
      return hash;
    },
    // Transforms an index hash, created with the function above, back
    // into a correctly sorted array.

    deIndexHash: function(hash) {
      var array, key, value;
      array = new ABM.Array();
      for (key in hash) {
        value = hash[key];
        array[value] = key;
      }
      return array;
    },
    // ### Topology operations

    // Return angle in [-pi, pi] radians from point1 to point2
    // [See: Math.atan2](http://goo.gl/JS8DF).

    angle: function(point1, point2, patches) {
      if (patches.isTorus) {
        return this.angleTorus(point1, point2, patches);
      } else {
        return this.angleEuclidian(point1, point2);
      }
    },
    // Euclidian radians toward.

    angleEuclidian: function(point1, point2) {
      return Math.atan2(point2.y - point1.y, point2.x - point1.x);
    },
    // Return the angle from x1, y1 to x2, y2 on torus using shortest
    // reflection.

    angleTorus: function(point1, point2, patches) {
      var closest;
      closest = this.closestTorusPoint(point1, point2, patches.width, patches.height);
      return this.angleEuclidian(point1, closest);
    },
    // Return true if point2 is in cone radians around heading radians
    // from point1.x, point2.x and within distance radius from point1.x,
    // point2.x. I.e. is point2 in cone/heading/radius from point1?

    inCone: function(heading, cone, radius, point1, point2, patches) {
      if (patches.isTorus) {
        return this.inConeTorus(heading, cone, radius, point1, point2, patches);
      } else {
        return this.inConeEuclidian(heading, cone, radius, point1, point2);
      }
    },
    // inCone for euclidian distance.

    inConeEuclidian: function(heading, cone, radius, point1, point2) {
      var angle;
      if (radius < this.distanceEuclidian(point1, point2)) {
        return false;
      }
      angle = this.angleEuclidian(point1, point2); // angle from 1 to 2
      return cone / 2 >= Math.abs(this.substractRadians(heading, angle));
    },
    // Return true if point2 is in cone radians around heading radians
    // from point1.x, point2.x and within distance radius from point1.x,
    // point2.x considering all torus reflections.

    inConeTorus: function(heading, cone, radius, point1, point2, patches) {
      var k, len, point, ref;
      ref = this.torus4Points(point1, point2, patches.width, patches.height);
      for (k = 0, len = ref.length; k < len; k++) {
        point = ref[k];
        if (this.inConeEuclidian(heading, cone, radius, point1, point)) {
          return true;
        }
      }
      return false;
    },
    // Return the distance between point1 and 2.

    // Not to be used directly. Run from agent or patch instead.

    distance: function(point1, point2, patches, options = {}) {
      if (patches.isTorus && !options.euclidian) {
        options.torus = true;
      }
      if (options.torus) {
        if (options.dimension) {
          return this.distanceMaxDimensionTorus(point1, point2, patches);
        } else {
          return this.distanceTorus(point1, point2, patches);
        }
      } else if (options.dimension) {
        return this.distanceMaxDimension(point1, point2);
      } else {
        return this.distanceEuclidian(point1, point2);
      }
    },
    // Return the Euclidean distance between point1 and 2.

    distanceEuclidian: function(point1, point2) {
      var distanceX, distanceY;
      distanceX = point1.x - point2.x;
      distanceY = point1.y - point2.y;
      return Math.sqrt(distanceX * distanceX + distanceY * distanceY);
    },
    // Return the [torus distance](http://goo.gl/PgJ5N) between two
    // points point1 (A) and point2 (B):

    //     dx = |point2.x - point1.x|
    //     dy = |point2.y - point1.y|
    //     d = sqrt(min(dx, W - dx)^2 + min(dy, H - dy)^2)

    // Torus note: ABMs often use a Torus topology where the right and
    // left edges fold to meet, and similarly for the top/bottom.

    // For points, this is easily handled with the mod function ..
    // insuring the point is within the rectangle modulo W & H.

    // The relationship *between* points is more difficult. The
    // relationship between A and B must also include the
    // towards-reflections around A, thus 4 points.

    //          |               |
    //          |      W        |
    //     -----+---------------+-----
    //      B1  |           B   |
    //          |               |  H
    //          |               |
    //          |  A            |
    //     -----+---------------+-----
    //      B3  |           B2  |
    //          |               |

    distanceTorus: function(point1, point2, patches) {
      var minX, minY, xDistance, yDistance;
      xDistance = Math.abs(point2.x - point1.x);
      yDistance = Math.abs(point2.y - point1.y);
      minX = Math.min(xDistance, patches.width - xDistance);
      minY = Math.min(yDistance, patches.height - yDistance);
      return Math.sqrt(minX * minX + minY * minY);
    },
    // Return the Max Dimension distance between point1 and 2.

    // Max dimension only looks for distance along the X and Y axis, 
    // and returns the biggest distance of the two.

    distanceMaxDimension: function(point1, point2) {
      var distanceX, distanceY;
      distanceX = Math.abs(point1.x - point2.x);
      distanceY = Math.abs(point1.y - point2.y);
      if (distanceX > distanceY) {
        return distanceX;
      } else {
        return distanceY;
      }
    },
    // Return the Max Dimension distance between point1 and 2.

    // Max dimension only looks for distance along the X and Y axis, 
    // and returns the biggest distance of the two.

    distanceMaxDimensionTorus: function(point1, point2, patches) {
      var minX, minY, xDistance, yDistance;
      xDistance = Math.abs(point2.x - point1.x);
      yDistance = Math.abs(point2.y - point1.y);
      minX = Math.min(xDistance, patches.width - xDistance);
      minY = Math.min(yDistance, patches.height - yDistance);
      if (minX > minY) {
        return minX;
      } else {
        return minY;
      }
    },
    // Return 4 torus point reflections of point2 around point1.

    torus4Points: function(point1, point2, width, height) {
      var xReflected, yReflected;
      [xReflected, yReflected] = this.torusReflect(point1, point2, width, height);
      return [
        point2,
        {
          x: xReflected,
          y: point2.y
        },
        {
          x: point2.x,
          y: yReflected
        },
        {
          x: xReflected,
          y: yReflected
        }
      ];
    },
    // Return closest of 4 torus points from point1 to 2.

    closestTorusPoint: function(point1, point2, width, height) {
      var x, xReflected, y, yReflected;
      [xReflected, yReflected] = this.torusReflect(point1, point2, width, height);
      if (Math.abs(xReflected - point1.x) < Math.abs(point2.x - point1.x)) {
        x = xReflected;
      } else {
        x = point2.x;
      }
      if (Math.abs(yReflected - point1.y) < Math.abs(point2.y - point1.y)) {
        y = yReflected;
      } else {
        y = point2.y;
      }
      return {
        x: x,
        y: y
      };
    },
    // Used in torus4Points.

    torusReflect: function(point1, point2, width, height) {
      var xReflected, yReflected;
      if (point2.x < point1.x) {
        xReflected = point2.x + width;
      } else {
        xReflected = point2.x - width;
      }
      if (point2.y < point1.y) {
        yReflected = point2.y + height;
      } else {
        yReflected = point2.y - height;
      }
      return [xReflected, yReflected];
    },
    // ### File I/O

    // Cache of file names used by file imports below.

    fileIndex: {},
    // Import an image, executing (async) optional function call(image)
    // on completion.

    importImage: function(name, call = function() {}) {
      var image;
      image = this.fileIndex[name];
      if (image != null) {
        if (image.isDone) {
          call(image);
        }
      } else {
        image = new Image();
        image.isDone = false;
        image.crossOrigin = "Anonymous";
        image.onload = function() {
          call(image);
          return image.isDone = true;
        };
        image.src = name;
        this.fileIndex[name] = image;
      }
      return image;
    },
    // Use XMLHttpRequest to fetch data of several types. Data Types:
    // text, arraybuffer, blob, json, document, [See
    // specification](http://goo.gl/y3r3h).

    // Method is "GET" or "POST". f is function to call onload, default
    // to no-op.

    xhrLoadFile: function(name, method = "GET", type = "text", call = function() {}) { // AJAX async request
      var xhr;
      xhr = this.fileIndex[name];
      if (xhr != null) {
        if (xhr.isDone) {
          call(xhr.response);
        }
      } else {
        xhr = new XMLHttpRequest();
        xhr.isDone = false;
        xhr.open(method, name); // POST mainly for security and large files
        xhr.responseType = type;
        xhr.onload = function() {
          call(xhr.response);
          return xhr.isDone = true;
        };
        this.fileIndex[name] = xhr;
        xhr.send();
      }
      return xhr;
    },
    // Return true if all files are loaded.

    filesLoaded: function(files = this.fileIndex) {
      var array, object;
      array = (function() {
        var k, len, ref, results;
        ref = this.ownValues(files);
        results = [];
        for (k = 0, len = ref.length; k < len; k++) {
          object = ref[k];
          results.push(object.isDone);
        }
        return results;
      }).call(this);
      return array.reduce((function(valueA, valueB) {
        return valueA && valueB;
      }), true);
    },
    // Wait for files to be loaded before executing callback call.

    waitOnFiles: function(call, files = this.fileIndex) {
      return this.waitOn((() => {
        return this.filesLoaded(files);
      }), call);
    },
    // Wait for function done() to return true before calling callback
    // call.

    waitOn: function(done, call) {
      if (done()) {
        return call();
      } else {
        return setTimeout((() => {
          return this.waitOn(done, call);
        }), 1000);
      }
    },
    // ### Image data operations

    // Make a copy of an image.

    // Note: new image will have the naturalWidth/Height of input image.
    // Should be sync.

    cloneImage: function(image) {
      var newImage;
      newImage = new Image();
      newImage.src = image.src;
      return newImage;
    },
    // Create a data array from an image's imageData
    // image may be a canvas.

    // The function call = call(imageData, rgbIndex) -> number.

    imageToData: function(image, call = this.pixelByte(0), arrayType = Uint8ClampedArray) {
      return this.imageRowsToData(image, image.height, call, arrayType);
    },
    imageRowsToData: function(image, rowsPerSlice, call = this.pixelByte(0), arrayType = Uint8ClampedArray) {
      var context, data, dataStart, i, idata, k, ref, rows, rowsDone;
      rowsDone = 0;
      data = new arrayType(image.width * image.height);
      while (rowsDone < image.height) {
        rows = Math.min(image.height - rowsDone, rowsPerSlice);
        context = this.imageSliceToContext(image, 0, rowsDone, image.width, rows); // REMIND: pass context
        idata = this.contextToImageData(context).data;
        dataStart = rowsDone * image.width;
        for (i = k = 0, ref = idata.length / 4; k < ref; i = k += 1) {
          data[dataStart + i] = call(idata, 4 * i);
        }
        rowsDone += rows;
      }
      return data;
    },
    imageSliceToContext: function(image, sx, sy, sw, sh, context) {
      if (context != null) {
        context.canvas.width = sw;
        context.canvas.height = sh;
      } else {
        context = this.createContext(sw, sh);
      }
      context.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
      return context;
    },
    pixelByte: function(n) {
      return function(byte, i) {
        return byte[i + n];
      };
    },
    // ### Canvas/Context operations

    // Create a new canvas of given width/height.

    createCanvas: function(width, height) {
      var canvas;
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      return canvas;
    },
    // As above, but returing the context object.

    // Note: context.canvas is the canvas for the context, and can be use
    // as an image.

    createContext: function(width, height, contextType = "2d") {
      var canvas, ref;
      canvas = this.createCanvas(width, height);
      if (contextType === "2d") {
        return canvas.getContext("2d");
      } else {
        return (ref = canvas.getContext("webgl")) != null ? ref : canvas.getContext("experimental-webgl");
      }
    },
    // Return a "layer" 2D/3D rendering context within the specified HTML
    // `<div>`, with the given width/height positioned absolutely at
    // top/left within the div, and with the z-index of z.

    // The z level gives us the capability of buildng a "stack" of
    // coordinated canvases.

    createLayer: function(div, width, height, z, context = "2d") { // a canvas context object
      var element;
      if (context === "img") {
        element = context = new Image();
        context.width = width;
        context.height = height;
      } else {
        element = (context = this.createContext(width, height, context)).canvas;
      }
      this.insertLayer(div, element, width, height, z);
      return context;
    },
    insertLayer: function(div, element, w, h, z) {
      element.setAttribute('style', `position:absolute;top:0;left:0;width:${w // Note: this erases existing style, el.style.position doesnt
};height:${h};z-index:${z}`);
      return div.appendChild(element);
    },
    setContextSmoothing: function(context, smoothing) {
      context.imageSmoothingEnabled = smoothing;
      context.mozImageSmoothingEnabled = smoothing;
      context.oImageSmoothingEnabled = smoothing;
      return context.webkitImageSmoothingEnabled = smoothing;
    },
    // Install identity transform. Call context.restore() to revert to
    // previous transform.

    setIdentity: function(context) {
      context.save(); // revert to native 2D transform
      return context.setTransform(1, 0, 0, 1, 0, 0);
    },
    // Clear the 2D/3D layer to be transparent.

    // Note: this [discussion](http://goo.gl/qekXS).

    clearContext: function(context) {
      if (context.save != null) {
        this.setIdentity(context);
        // context.canvas.width = context.canvas.width not used so as to preserve
        // patch coordinates
        context.clearRect(0, 0, context.canvas.width, context.canvas.height);
        return context.restore(); // 3D
      } else {
        context.clearColor(0, 0, 0, 0); // transparent!
        return context.clear(context.COLOR_BUFFER_BIT | context.DEPTH_BUFFER_BIT); // test for 2D context
      }
    },
    // Fill the 2D/3D layer with the given color.

    fillContext: function(context, color) {
      if (context.fillStyle != null) {
        this.setIdentity(context);
        context.fillStyle = color.rgbString();
        context.fillRect(0, 0, context.canvas.width, context.canvas.height);
        return context.restore(); // 3D
      } else {
        context.clearColor(...color, 1); // alpha = 1 unless color is rgba
        return context.clear(context.COLOR_BUFFER_BIT | context.DEPTH_BUFFER_BIT); // test for 2D context
      }
    },
    // Draw string of the given color at the xy location, in context
    // pixel coordinates. Use setIdentity .. reset if a transform is
    // being used by caller.

    contextDrawText: function(context, string, x, y, color = u.color.black, setIdentity = true) {
      if (setIdentity) {
        this.setIdentity(context);
      }
      context.fillStyle = color.rgbString();
      context.fillText(string, x, y);
      if (setIdentity) {
        return context.restore();
      }
    },
    // Set the element text align and baseline drawing parameters

    // * font is a HTML/CSS string like: "9px sans-serif"
    // * align is left right center start end
    // * baseline is top hanging middle alphabetic ideographic bottom

    // See [reference](http://goo.gl/AvEAq) for details.

    contextTextParams: function(context, font, align = "center", baseline = "middle") {
      context.font = font;
      context.textAlign = align;
      return context.textBaseline = baseline;
    },
    elementTextParams: function(element, font, align = "center", baseline = "middle") {
      if (element.canvas != null) {
        element = element.canvas;
      }
      element.style.font = font;
      element.style.textAlign = align;
      return element.style.textBaseline = baseline;
    },
    // Convert a canvas to an image, executing fcn f on completion.
    // Generally can skip callback but see [stackoverflow](http://goo.gl/kIk2U)

    // Note: uses toDataURL thus possible cross origin problems.

    // Fix: use context.canvas for programatic imaging.

    contextToDataUrl: function(context) {
      return context.canvas.toDataURL("image/png");
    },
    contextToDataUrlImage: function(context, call) {
      var image;
      image = new Image();
      if (call != null) {
        image.onload = function() {
          return call(image);
        };
      }
      image.src = context.canvas.toDataURL("image/png");
      return image;
    },
    // Convert a context to an imageData object.

    contextToImageData: function(context) {
      return context.getImageData(0, 0, context.canvas.width, context.canvas.height);
    },
    // Draw an image centered at x, y w/ image size dx, dy.
    // See [this tutorial](http://goo.gl/VUlhY).

    drawCenteredImage: function(context, image, radians, x, y, dx, dy) {
      // presume save/restore surrounds this
      context.translate(x, y); // translate to center
      context.rotate(radians);
      return context.drawImage(image, -dx / 2, -dy / 2);
    },
    // Duplicate a context's image. Returns the new context, use
    // context.canvas for canvas.

    copyContext: function(context) {
      var newContext;
      newContext = this.createContext(context.canvas.width, context.canvas.height);
      newContext.drawImage(context.canvas, 0, 0);
      return newContext;
    },
    // Resize a context/canvas and preserve data.

    resizeContext: function(context, width, height, scale = false) { // http://goo.gl/Tp90B
      var newContext;
      newContext = this.copyContext(context);
      context.canvas.width = width;
      context.canvas.height = height;
      return context.drawImage(newContext.canvas, 0, 0);
    },
    // ### Misc / helpers

    // Return a linear interpolation between low and high.
    // Scale is in [0 - 1], and the result is in [low, high].

    linearInterpolate: function(low, high, scale) {
      return low + (high - low) * scale;
    },
    // Return argument unchanged; for primitive arrays or objs sorted by
    // reference.

    identityFunction: function(object) {
      return object;
    },
    // Return a function that returns an object's property. Property in
    // function closure.

    propertyFunction: function(property) {
      return function(object) {
        return object[property];
      };
    },
    // Return a function that returns an object's property. Property in
    // function closure.

    propertySortFunction: function(property) {
      return function(objectA, objectB) {
        if (objectA[property] < objectB[property]) {
          return -1;
        } else if (objectA[property] > objectB[property]) {
          return 1;
        } else {
          return 0;
        }
      };
    },
    // Return a JS array given a TypedArray.

    // To create TypedArray from JS array: new Uint8Array(js array) etc.

    typedToJS: function(typedArray) {
      var i, k, len, results;
      results = [];
      for (k = 0, len = typedArray.length; k < len; k++) {
        i = typedArray[k];
        results.push(i);
      }
      return results;
    }
  };

  // Set the shortcut

  u = ABM.util;

  // Dummy class for codo doc generator.

  // @include ABM.util
  ABM.Util = class Util {};

  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

  // Array utility functions. Are added to ABM.Array.

  // TODO allow be used in user models through an ABM.noArray() function.

  // @mixin # for codo doc generator
  ABM.util.array = {
    // The static `ABM.Array.from` as a method.  Used by methods creating
    // new arrays.

    from: function(array, arrayType) {
      return ABM.Array.from(array, arrayType);
    },
    // Return string representative of agentset.

    toString: function(array) {
      var object;
      return "[" + ((function() {
        var k, len, results;
        results = [];
        for (k = 0, len = array.length; k < len; k++) {
          object = array[k];
          results.push(object.toString());
        }
        return results;
      })()).join(", ") + "]";
    },
    // Return an array of floating pt numbers as strings at given
    // precision; useful for printing.

    toFixed: function(array, precision = 2) {
      var k, len, newArray, number;
      newArray = [];
      for (k = 0, len = array.length; k < len; k++) {
        number = array[k];
        newArray.push(number.toFixed(precision));
      }
      return newArray;
    },
    // Does the array have any elements? Is the array empty?

    any: function(array) {
      return !this.empty(array);
    },
    // Checks for emptyness.

    empty: function(array) {
      return array.length === 0;
    },
    // Clears the array.

    clear: function(array) {
      array.length = 0;
      return array;
    },
    // Make a copy of the array. Needed when you don't want to modify the
    // given array with mutator methods like sort, splice or your own
    // functions. By giving begin/arguments, retrieve a subset of the
    // array. Works with TypedArrays too.

    clone: function(array, begin = null, end = null) {
      var method;
      if (array.slice != null) {
        method = "slice";
      } else {
        method = "subarray";
      }
      if (begin != null) {
        return array[method](begin, end);
      } else {
        return array[method](0);
      }
    },
    // Return first element of array.

    first: function(array) {
      return array[0];
    },
    // Return last element of array.

    last: function(array) {
      if (this.empty(array)) {
        return void 0;
      } else {
        return array[array.length - 1];
      }
    },
    // Return all elements of array that match condition.

    select: function(array, condition) {
      var k, len, newArray, object;
      newArray = new ABM.Array();
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        if (condition(object)) {
          newArray.push(object);
        }
      }
      return newArray;
    },
    // Return all elements of array that don't match condition.

    reject: function(array, condition) {
      var k, len, newArray, object;
      newArray = new ABM.Array();
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        if (!condition(object)) {
          newArray.push(object);
        }
      }
      return newArray;
    },
    // Return random element of array or number random elements of array.

    // Note: Objects are presumed unique, and the same object will never
    // be included twice if more than one random object is requested.

    // Note: clone, shuffle then first number has poor performance.

    // Options:
    //   size: Size of the requested sample (defaults to one if null).
    //   condition: Function that elements should return true for
    //     elements.

    sample: function(array, options) {
      var newArray, object, rejects;
      if ((options == null) || u.isNumber(options)) {
        options = {
          size: options
        };
      }
      if (this.empty(array) && (options.size == null)) {
        return null;
      }
      options.size = Math.floor(options.size);
      if (options.size === 0) {
        return new ABM.Array();
      }
      if (options.condition != null) {
        return this.sample(this.select(array, options.condition), {
          size: options.size
        });
      } else if (options.size) {
        if (options.uniqueArray == null) {
          options.uniqueArray = array.clone().uniq();
        }
        if (options.size > options.uniqueArray.length) {
          options.size = options.uniqueArray.length;
        }
        if (options.size * 1.8 > options.uniqueArray.length) {
          // sampling way more than half, faster to sample those rejected
          rejects = this.sample(array, u.merge(options, {
            size: options.uniqueArray.length - options.size
          }));
          return this.shuffle(this.remove(options.uniqueArray, rejects));
        } else {
          newArray = new ABM.Array();
          object = true;
          while (newArray.length < options.size && (object != null)) {
            // array, not unique to preserve odds
            object = array[u.randomInt(array.length)];
            if (object && indexOf.call(newArray, object) < 0) {
              newArray.push(object);
            }
          }
          return newArray;
        }
      } else {
        return array[u.randomInt(array.length)];
      }
    },
    // True if object is in array.

    contains: function(array, object) {
      return array.indexOf(object) >= 0;
    },
    // Remove one or more objects from an array. Error if an object not
    // in array.

    // Error if object not in array.

    remove: function(array, objects) {
      var k, len, object;
      if (u.isArray(objects)) {
        for (k = 0, len = objects.length; k < len; k++) {
          object = objects[k];
          this.removeItem(array, object);
        }
      } else {
        this.removeItem(array, objects);
      }
      return array;
    },
    // Removes a single object from an array. Even if it is an array
    // itself.

    // Error if object not in array.

    removeItem: function(array, object) {
      var index;
      while (true) {
        index = array.indexOf(object);
        if (index === -1) {
          break;
        }
        array.splice(index, 1);
      }
      return array;
    },
    // Randomize the elements of this array, in place.

    // Uses the Fisher-Yates shuffle, which makes every order equally
    // likely (sorting with a random comparison function does not, and its
    // result depends on the browser's sort algorithm).

    shuffle: function(array) {
      var i, j;
      i = array.length;
      while (i > 1) {
        j = u.randomInt(i);
        i -= 1;
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    },
    // Return object when call(object) min/max in array. Error if array empty.
    // If f is a string, return element with max value of that property.
    // If "valueToo" then return a 2-array of the element and the value;
    // used for cases where f is costly function.

    //     array = [{x: 1, y: 2}, {x: 3, y: 4}]
    //     array.min()
    //     # returns {x: 1, y: 2} 5

    //     [min, dist2] = array.min(((o) -> o.x * o.x + o.y * o.y), true)
    //     # returns {x: 3, y: 4}

    min: function(array, call = u.identityFunction, valueToo = false) {
      var k, len, minObject, minValue, object, value;
      if (this.empty(array)) {
        u.error("min: empty array");
      }
      if (u.isString(call)) {
        call = u.propertyFunction(call);
      }
      minValue = 2e308;
      minObject = null;
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        value = call(object);
        if (value < minValue) {
          minValue = value;
          minObject = object;
        }
      }
      if (valueToo) {
        return [minObject, minValue];
      } else {
        return minObject;
      }
    },
    // See min.

    max: function(array, call = u.identityFunction, valueToo = false) {
      var k, len, maxObject, maxValue, object, value;
      if (this.empty(array)) {
        u.error("max: empty array");
      }
      if (u.isString(call)) {
        call = u.propertyFunction(call);
      }
      maxValue = -2e308;
      maxObject = null;
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        value = call(object);
        if (value > maxValue) {
          maxValue = value;
          maxObject = object;
        }
      }
      if (valueToo) {
        return [maxObject, maxValue];
      } else {
        return maxObject;
      }
    },
    // Sums up the contents of the array.

    sum: function(array, call = u.identityFunction) {
      var k, len, object, value;
      if (u.isString(call)) {
        call = u.propertyFunction(call);
      }
      value = 0;
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        value += call(object);
      }
      return value;
    },
    // Calculates the average of the array.

    average: function(array, call = u.identityFunction) {
      return this.sum(array, call) / array.length;
    },
    // Returns the median for the array.

    median: function(array) {
      var middle;
      if (array.sort != null) {
        array = this.clone(array);
      } else {
        array = u.typedToJS(array);
      }
      middle = (array.length - 1) / 2;
      this.sort(array, function(a, b) {
        return a - b; // numerically, not as text
      });
      return (array[Math.floor(middle)] + array[Math.ceil(middle)]) / 2;
    },
    // Return histogram of o when f(o) is a numeric value in array.
    // Histogram interval is bin. Error if array empty. If call
    // is a string, return histogram of that property.

    // In examples below, histogram returns [3, 1, 1, 0, 0, 1]

    //     array = [1, 3, 4, 1, 1, 10]
    //     histogram = histogram array, 2, (i) -> i

    //     hash = ({id:i} for i in array)
    //     histogram = histogram hash, 2, (o) -> o.id
    //     histogram = histogram hash, 2, "id"

    histogram: function(array, binSize = 1, call = u.identityFunction) {
      var histogram, integer, k, l, len, len1, object, value;
      if (u.isString(call)) {
        call = u.propertyFunction(call);
      }
      histogram = [];
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        integer = Math.floor(call(object) / binSize);
        histogram[integer] || (histogram[integer] = 0);
        histogram[integer] += 1;
      }
      for (integer = l = 0, len1 = histogram.length; l < len1; integer = ++l) {
        value = histogram[integer];
        if (value == null) {
          histogram[integer] = 0;
        }
      }
      return histogram;
    },
    // Mutator. Sort array of objects in place by the function f. If f
    // is string, f returns property of object.

    // Returns array.

    // Clone first if you want to preserve the original array.

    //     array = [{i: 1}, {i: 5}, {i: -1}, {i: 2}, {i: 2}]
    //     sortBy array, "i"
    //     # array now is [{i: -1}, {i: 1}, {i: 2}, {i: 2}, {i:5}]

    sort: function(array, call) {
      if (u.isString(call)) { // use item[f] if f is string
        call = u.propertySortFunction(call);
      }
      // Array sort throws a TypeError when given null, so leave it out
      if (call != null) {
        array._sort(call);
      } else {
        array._sort();
      }
      return array;
    },
    // Mutator. Removes dups, by reference, in place from array. Note
    // "by reference" means literally same object, not copy. Returns
    // array. Clone first if you want to preserve the original array.

    //     ids = ({id: i} for i in [0..10])
    //     array = (ids[i] for i in [1, 3, 4, 1, 1, 10])
    //     # array is [{id: 1}, {id: 3}, {id: 4}, {id: 1}, {id: 1}, {id: 10}]

    //     arrayB = clone array
    //     sortBy arrayB, "id"
    //     # arrayB is [{id:1}, {id: 1}, {id: 1}, {id: 3}, {id: 4}, {id: 10}]

    //     uniq arrayB
    //     # arrayB now is [{id:1}, {id: 3}, {id: 4}, {id: 10}]

    uniq: function(array) {
      var hash, i;
      hash = {};
      i = 0;
      while (i < array.length) {
        if (hash[array[i]] === true) {
          array.splice(i, 1);
          i -= 1;
        } else {
          hash[array[i]] = true;
        }
        i += 1;
      }
      return array;
    },
    // Return a new array composed of the rows of a matrix.

    //     array = [[1, 2, 3], [4, 5, 6]]
    //     array.flatten()
    //     # returns [1, 2, 3, 4, 5, 6]

    flatten: function(array) {
      return array.reduce(function(arrayA, arrayB) {
        if (!u.isArray(arrayA)) {
          arrayA = new ABM.Array(arrayA);
        }
        return arrayA.concat(arrayB);
      });
    },
    // Returns a new array that has addArray appended.

    // Concat checks [[ClassName]], and this does not work for things
    // inheriting from Array.

    concat: function(array, addArray) {
      var element, k, len, newArray;
      newArray = array.clone();
      if (u.isArray(addArray)) {
        for (k = 0, len = addArray.length; k < len; k++) {
          element = addArray[k];
          newArray.push(element);
        }
      } else {
        newArray.push(addArray);
      }
      return newArray;
    },
    // Return an array with values in [low, high], defaults to [0, 1].
    // Note: to have a half-open interval, [low, high), try high = high - .00009

    normalize: function(array, low = 0, high = 1) {
      var k, len, max, min, newArray, number, scale;
      min = this.min(array);
      max = this.max(array);
      scale = 1 / (max - min);
      newArray = [];
      for (k = 0, len = array.length; k < len; k++) {
        number = array[k];
        newArray.push(u.linearInterpolate(low, high, scale * (number - min)));
      }
      return newArray;
    },
    normalizeInt: function(array, low, high) {
      var i;
      return (function() {
        var k, len, ref, results;
        ref = this.normalize(array, low, high);
        results = [];
        for (k = 0, len = ref.length; k < len; k++) {
          i = ref[k];
          results.push(Math.round(i));
        }
        return results;
      }).call(this);
    },
    // ### Property & debugging

    // Useful in console.
    // Also see [CoffeeConsole](http://goo.gl/1i7bd) Chrome extension.

    // Similar to NetLogo ask & with operators.
    // Use:

    //     array.with((object) -> object.x < 5)
    //       .ask((object) -> object.x = object.x + 1)
    //     myModel.agents.with((object) -> object.id < 100)
    //       .ask(object.color = u.color.red)

    ask: function(array, call) {
      var k, len, object;
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        call(object);
      }
      return array;
    },
    with: function(array, functionString) {
      var object;
      if (u.isString(functionString)) {
        eval("f=function(object){return " + functionString + ";}");
      }
      return this.from((function() {
        var k, len, results;
        results = [];
        for (k = 0, len = array.length; k < len; k++) {
          object = array[k];
          if (functionString(object)) {
            results.push(object);
          }
        }
        return results;
      })());
    },
    // Property access, also useful for debugging.

    // Return an array of a property of the BreedSet.

    //     array.getProperty("x") # [1, 8, 6, 2, 2]
    //     array.getProperty("x") # [2, 8, 6, 3, 3]

    getProperty: function(array, property) {
      var k, len, newArray, object;
      newArray = new ABM.Array();
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        newArray.push(object[property]);
      }
      return newArray;
    },
    // Set the property of the agents to a given value. If value is an
    // array, its values will be used, indexed by agentSet's index. This
    // is generally used via: getProperty, modify results, setProperty.

    //     set.setProperty "x", 2
    //     # {id: 4, x: 2, y: 3}, {id: 5, x: 2, y: 1}

    setProperty: function(array, property, value) {
      var k, len, object;
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        object[property] = value;
      }
      return array;
    },
    // Return an array without given object.

    //     as = AS.clone().other(AS[0])
    //     as.getProperty "id" # [1, 2, 3, 4]

    other: function(array, given) {
      var k, len, newArray, object;
      newArray = new ABM.Array();
      for (k = 0, len = array.length; k < len; k++) {
        object = array[k];
        if (object !== given) {
          newArray.push(object);
        }
      }
      return newArray;
    }
  };

  // ### Extensions

  // Extends ABM.Array and util
  ABM.util.array.extender = {
    methods: function() {
      var key, ref, results, value;
      ref = ABM.util.array;
      results = [];
      for (key in ref) {
        value = ref[key];
        if (typeof value === 'function') {
          results.push(key);
        }
      }
      return results;
    },
    extendArray: function(className) {
      var k, len, method, methods, results;
      methods = this.methods();
      results = [];
      for (k = 0, len = methods.length; k < len; k++) {
        method = methods[k];
        results.push(eval(`${className}.prototype.${method} = function() {
  var options, _ref, _ret;
  options = 1 <= arguments.length ? Array.prototype.slice.call(arguments, 0) : [];
  _ret = (_ref = u.array).${method}.apply(_ref, [this].concat(Array.prototype.slice.call(options)));
  if (ABM.util.isArray(_ret)) {
    return this.constructor.from(_ret);
  } else {
    return _ret;
  }
};`));
      }
      return results;
    }
  };

  // Dummy class for codo doc generator.

  // @include ABM.util.array
  ABM.Util.Array = class Array {};

  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

  // Shim for `Array.indexOf` if not implemented.

  // Use [es5-shim](https://github.com/kriskowal/es5-shim) if additional
  // shims are needed.

  (base1 = Array.prototype).indexOf || (base1.indexOf = function(given) {
    var i, k, len, object, ref;
    ref = this;
    for (i = k = 0, len = ref.length; k < len; i = ++k) {
      object = ref[i];
      if (object === given) {
        return i;
      }
    }
    return -1;
  });

  // TODO look into more.

  // Keeps a copy of the original sort method for use within our
  // redifinition.

  Array.prototype._sort = Array.prototype.sort;

  // The built-in push. Inside the class below, Array refers to the class
  // itself (CoffeeScript names it after the last part of ABM.Array).

  arrayPush = Array.prototype.push;

  ABM.Array = (function(superClass) {
    // An array, with some helper methods added in from ABM.util.array.

    // It is a subclass of `Array` and is the base class for `ABM.Set`.

    // Note: subclassing `Array` can be dangerous but thus far we've
    // resolved all related problems. See Trevor Burnham's
    // [comments](http://goo.gl/Lca8g)

    // for codo doc generator
    // @include ABM.util.array
    class Array extends superClass {
      // ### Static members

        // A static wrapper function converting an array into an `ABM.Array`.

      // It gains access to all the methods below. Ex:

      //     array = [1, 2, 3]
      //     ABM.Array.from(array)
      //     randomNr = array.random()

      static from(array, arrayType = ABM.Array) {
        var ref;
        array.__proto__ = (ref = arrayType.prototype) != null ? ref : arrayType.constructor.prototype;
        return array;
      }

      // Constructs the ABM.Array, containing the given elements. Note that,
      // unlike Array, a single number is an element, not a length.

      constructor(...options) {
        super();
        arrayPush.apply(this, options);
      }

    };

    return Array;

  }).call(this, Array);

  // Array methods that create a new array (map, filter, slice, splice)
  // return a plain Array, as they did before ABM.Array was a real
  // subclass. With the default they would call the constructor above with
  // a length, which it would take as an element.

  Object.defineProperty(ABM.Array, Symbol.species, {
    get: function() {
      return Array;
    }
  });

  // ### Extending

  // All methods are added by this call.

  ABM.util.array.extender.extendArray('ABM.Array');

  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

  // A *very* simple shapes module for drawing
  // [NetLogo-like](http://ccl.northwestern.edu/netlogo/docs/) agents.

  // Each shape is a named object with two members:
  // a boolean rotate and a draw procedure and two optional
  // properties: image for images, and shortcut for a transform-less version of draw.
  // The shape is used in the following context with a color set
  // and a transform such that the shape should be drawn in a -.5 to .5 square

  //     context.save()
  //     context.fillStyle = color.rgbString()
  //     context.translate x, y; context.scale size, size;
  //     context.rotate heading if shape.rotate
  //     context.beginPath(); shape.draw(context); context.closePath()
  //     context.fill()
  //     context.restore()

  // The list of current shapes, via `u.shapes.names()` below, is:

  //     ["default", "triangle", "arrow", "bug", "pyramid",
  //       "circle", "square", "pentagon", "ring", "cup", "person"]

  // @mixin # for codo doc generator
  ABM.util.shapes = {
    // A simple polygon utility: c is the 2D context, and a is an array
    // of 2D points; c.closePath() and c.fill() will be called by the
    // calling agent, see initial discription of drawing context. It is
    // used in adding a new shape above.

    polygon: function(context, array) {
      var i, k, len, position;
      for (i = k = 0, len = array.length; k < len; i = ++k) {
        position = array[i];
        if (i === 0) {
          context.moveTo(position[0], position[1]);
        } else {
          context.lineTo(position[0], position[1]);
        }
      }
      return null;
    },
    // Centered drawing primitives: centered on x, y with a given
    // width/height size. Useful for shortcuts.

    centered_circle: function(context, x, y, size) {
      // centered circle
      return context.arc(x, y, size / 2, 0, 2 * Math.PI);
    },
    // Centered counter clockwise circle.

    counter_centered_circle: function(context, x, y, size) {
      return context.arc(x, y, size / 2, 0, 2 * Math.PI, true);
    },
    // Centered image.

    centered_image: function(context, x, y, size, image) {
      context.scale(1, -1);
      context.drawImage(image, x - size / 2, y - size / 2, size, size);
      return context.scale(1, -1);
    },
    // Centered square.

    centered_square: function(context, x, y, size) {
      return context.fillRect(x - size / 2, y - size / 2, size, size);
    },
    // An async util for delayed drawing of images into sprite slots.

    fillSlot: function(slot, image) {
      slot.context.save();
      slot.context.scale(1, -1);
      slot.context.drawImage(image, slot.x, -(slot.y + slot.spriteSize), slot.spriteSize, slot.spriteSize);
      return slot.context.restore();
    },
    // The spritesheet data, indexed by spriteSize.

    spriteSheets: new ABM.Array(),
    // The module returns the following object:

    default: {
      rotate: true,
      draw: function(context) {
        return u.shapes.polygon(context, [[.5, 0], [-.5, -.5], [-.25, 0], [-.5, .5]]);
      }
    },
    triangle: {
      rotate: true,
      draw: function(context) {
        return u.shapes.polygon(context, [[.5, 0], [-.5, -.4], [-.5, .4]]);
      }
    },
    arrow: {
      rotate: true,
      draw: function(context) {
        return u.shapes.polygon(context, [[.5, 0], [0, .5], [0, .2], [-.5, .2], [-.5, -.2], [0, -.2], [0, -.5]]);
      }
    },
    bug: {
      rotate: true,
      draw: function(context) {
        context.strokeStyle = context.fillStyle;
        context.lineWidth = .05;
        u.shapes.polygon(context, [[.4, .225], [.2, 0], [.4, -.225]]);
        context.stroke();
        context.beginPath();
        u.shapes.centered_circle(context, .12, 0, .26);
        u.shapes.centered_circle(context, -.05, 0, .26);
        return u.shapes.centered_circle(context, -.27, 0, .4);
      }
    },
    pyramid: {
      rotate: false,
      draw: function(context) {
        return u.shapes.polygon(context, [[0, .5], [-.433, -.25], [.433, -.25]]);
      }
    },
    circle: { // Note: NetLogo's dot is simply circle with a small size
      shortcut: function(context, x, y, size) {
        context.beginPath();
        u.shapes.centered_circle(context, x, y, size);
        context.closePath();
        return context.fill();
      },
      rotate: false,
      draw: function(context) {
        return u.shapes.centered_circle(context, 0, 0, 1); // c.arc 0, 0,.5, 0, 2 * Math.PI
      }
    },
    square: {
      shortcut: function(context, x, y, size) {
        return u.shapes.centered_square(context, x, y, size);
      },
      rotate: false,
      draw: function(context) {
        return u.shapes.centered_square(context, 0, 0, 1); //c.fillRect -.5, -.5, 1 , 1
      }
    },
    pentagon: {
      rotate: false,
      draw: function(context) {
        return u.shapes.polygon(context, [[0, .45], [-.45, .1], [-.3, -.45], [.3, -.45], [.45, .1]]);
      }
    },
    ring: {
      rotate: false,
      draw: function(context) {
        u.shapes.centered_circle(context, 0, 0, 1);
        context.closePath();
        return u.shapes.counter_centered_circle(context, 0, 0, .6);
      }
    },
    filledRing: {
      rotate: false,
      draw: function(context) {
        var tempStyle;
        u.shapes.centered_circle(context, 0, 0, 1);
        tempStyle = context.fillStyle; // save fill style
        context.fillStyle = context.strokeStyle; // use stroke style for larger circle
        context.fill();
        context.fillStyle = tempStyle;
        context.beginPath();
        return u.shapes.centered_circle(context, 0, 0, 0.8);
      }
    },
    person: {
      rotate: false,
      draw: function(context) {
        u.shapes.polygon(context, [[.15, .2], [.3, 0], [.125, -.1], [.125, .05], [.1, -.15], [.25, -.5], [.05, -.5], [0, -.25], [-.05, -.5], [-.25, -.5], [-.1, -.15], [-.125, .05], [-.125, -.1], [-.3, 0], [-.15, .2]]);
        context.closePath();
        return u.shapes.centered_circle(context, 0, .35, .30);
      }
    },
    // Return a list of the available shapes, see above.
    names: function() {
      var array, name, ref, value;
      array = new ABM.Array();
      ref = this;
      for (name in ref) {
        if (!hasProp.call(ref, name)) continue;
        value = ref[name];
        if ((value.rotate != null) && (value.draw != null)) {
          array.push(name);
        }
      }
      return array;
    },
    // Add your own shape. Will be included in names list.

    // Usage:

    //     u.shapes.add "test", true, (c) -> # bowtie/hourglass
    //       u.shapes.polygon c, [[-.5, -.5], [.5, .5], [-.5, .5], [.5, -.5]]

    // Note: an image that is not rotated automatically gets a shortcut.

    add: function(name, rotate, draw, shortcut) { // draw can be an image, shortcut defaults to null
      var shape;
      if (u.isFunction(draw)) {
        shape = {rotate, draw};
      } else {
        shape = {
          rotate,
          image: draw,
          draw: function(context) {
            return this.centered_image(context, .5, .5, 1, this.image);
          }
        };
      }
      this[name] = shape;
      if (shortcut != null) {
        return shape.shortcut = shortcut;
      } else if ((shape.image != null) && !shape.rotate) {
        return shape.shortcut = function(context, x, y, size) {
          return this.centered_image(context, x, y, size, this.image);
        }; // can override image default shortcut if needed
      }
    },
    // Two draw procedures, one for shapes, the other for sprites made
    // from shapes.

    draw: function(context, shape, x, y, size, rad, color, strokeColor) {
      if (shape.shortcut != null) {
        if (shape.image == null) {
          context.fillStyle = color.rgbString();
        }
        shape.shortcut(context, x, y, size);
      } else {
        context.save();
        context.translate(x, y);
        if (size !== 1) {
          context.scale(size, size);
        }
        if (rad !== 0) {
          context.rotate(rad);
        }
        if (shape.image != null) {
          shape.draw(context);
        } else {
          context.fillStyle = color.rgbString();
          if (strokeColor) {
            context.strokeStyle = strokeColor.rgbString();
            context.lineWidth = 0.05;
          }
          context.save();
          context.beginPath();
          shape.draw(context);
          context.closePath();
          context.restore();
          context.fill();
          if (strokeColor) {
            context.stroke();
          } // is an image, not a path function
        }
        context.restore();
      }
      return shape;
    },
    drawSprite: function(context, slot, x, y, size, radians) {
      if (radians === 0) {
        context.drawImage(slot.context.canvas, slot.x, slot.y, slot.spriteSize, slot.spriteSize, x - size / 2, y - size / 2, size, size);
      } else {
        context.save();
        context.translate(x, y); // see http://goo.gl/VUlhY for drawing centered rotated images
        context.rotate(radians);
        context.drawImage(slot.context.canvas, slot.x, slot.y, slot.spriteSize, slot.spriteSize, -size / 2, -size / 2, size, size);
        context.restore();
      }
      return slot;
    },
    // Convert a shape to a sprite by allocating a sprite sheet "slot"
    // and drawing the shape to fit it. Return existing sprite if
    // duplicate.

    shapeToSprite: function(name, color, size, strokeColor) {
      var context, foundSlot, index, shape, slot, slotSize, spriteSize, strokePadding, x, y;
      spriteSize = Math.ceil(size);
      strokePadding = 4;
      slotSize = spriteSize + strokePadding;
      shape = this[name];
      if (shape.image != null) {
        index = name;
      } else {
        index = `${name}-${color.rgbString()}`;
      }
      context = this.spriteSheets[slotSize];
      // Create sheet for this bit size if it does not yet exist
      if (context == null) {
        this.spriteSheets[slotSize] = context = u.createContext(slotSize * 10, slotSize);
        context.nextX = 0;
        context.nextY = 0;
        context.index = {};
      }
      if ((foundSlot = context.index[index]) != null) {
        // Return matching sprite if index match found
        return foundSlot;
      }
      // Extend the sheet if we're out of space
      if (slotSize * context.nextX === context.canvas.width) {
        u.resizeContext(context, context.canvas.width, context.canvas.height + slotSize);
        context.nextX = 0;
        context.nextY++;
      }
      // Create the sprite "slot" object and install in index object
      x = slotSize * context.nextX + strokePadding / 2;
      y = slotSize * context.nextY + strokePadding / 2;
      slot = {context, x, y, size, spriteSize, name, color, strokeColor, index};
      context.index[index] = slot;
      // Draw the shape into the sprite slot
      if (shape.image != null) {
        if (shape.image.height !== 0) {
          this.fillSlot(slot, shape.image);
        } else {
          shape.image.onload = function() {
            return this.fillSlot(slot, shape.image);
          };
        }
      } else {
        context.save();
        context.translate((context.nextX + 0.5) * slotSize, (context.nextY + 0.5) * slotSize);
        context.scale(spriteSize, spriteSize);
        context.fillStyle = color.rgbString();
        if (strokeColor) {
          context.strokeStyle = strokeColor.rgbString();
          context.lineWidth = 0.05;
        }
        context.save();
        context.beginPath();
        shape.draw(context);
        context.closePath();
        context.restore();
        context.fill();
        if (strokeColor) {
          context.stroke();
        }
        context.restore(); // is an image, not a path function
      }
      context.nextX++;
      return slot;
    }
  };

  // Dummy class for codo doc generator.

  // @include ABM.util.shapes
  ABM.Util.Shapes = class Shapes {};

  ABM.Color = (function() {
    // AgentBase is Free Software, available under GPL v3 or any later version.
    // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
    // AgentBase (c) 2014, Wybo Wiersma.

      // Returns a color based on a given string.

    class Color extends ABM.Array {
      // ### Static members

        // Helper static wrapper converting an array into an `ABM.Color`.

      // It gains access to all the methods below. Ex:

      //     array = [1, 2, 3]
      //     ABM.Array.from(array)
      //     randomNr = array.random()

      static from(array, arrayType = ABM.Array) {
        var arrayString, ref;
        arrayString = array.toString();
        if (!this._color_cache[arrayString]) {
          array.__proto__ = (ref = ABM.Color.prototype) != null ? ref : ABM.Color.constructor.prototype;
          this._color_cache[arrayString] = array;
          this._color_list.push(arrayString);
          if (this._color_list.length > 200) {
            delete this._color_cache[this._color_list.shift()];
          }
        }
        return this._color_cache[arrayString];
      }

      // Helper static for getting the color from one of the 140 CSS
      // color names.

      static fromName(colorIn) {
        colorIn = colorIn.toLowerCase().replace(/(\s|-)/, "");
        // All colors are set as ABM.Color.red at the bottom of this file.
        return this[colorIn];
      }

      // Helper static for getting the rgb array from a hex string.

      // Acceptable input:

      // #ff00ff
      // #ffa
      // ffa

      static fromHex(colorIn) {
        colorIn = colorIn.toLowerCase();
        if (/^#?([0-9]|[a-f])+$/.test(colorIn)) {
          if (colorIn[0] === '#') {
            colorIn = colorIn.subStr(1, 6);
          }
          if (colorIn.length === 3) {
            colorIn = colorIn[0] + colorIn[0] + colorIn[1] + colorIn[1] + colorIn[2] + colorIn[2];
          }
          if (colorIn.length === 6) {
            return this.from([parseInt(colorIn.slice(0, 2), 16), parseInt(colorIn.slice(2, 4), 16), parseInt(colorIn.slice(4, 6), 16)]);
          }
        }
      }

      // Return a random Color.

      // Plain random if no arg.

      // "gray", or type: "gray", for gray
      // "bright", or type: "bright", for a bright colormap
      // "map", or map: [the, colors], for a selection from a set
      // min: min r, g & b color
      // max: max r, g & b color

      // Colormaps are incompatible with min & max.

      static random(options = {}) {
        var color, i, k, l, max, min, random;
        if (u.isString(options)) {
          if (options === "map") {
            options = {
              map: [0, 63, 127, 191, 255]
            };
          } else {
            options = {
              type: options
            };
          }
        }
        if (options.type === "bright") {
          return this.random({
            map: [0, 127, 255]
          });
        }
        if (options.map) {
          color = [u.array.sample(options.map), u.array.sample(options.map), u.array.sample(options.map)];
        } else {
          color = [];
          if (options.type === "gray") {
            min = options.min || 64;
            max = options.max || 192;
            random = u.randomInt(min, max);
            for (i = k = 0; k <= 2; i = ++k) {
              color[i] = random;
            }
          } else {
            min = options.min || 0;
            max = options.max || 256;
            for (i = l = 0; l <= 2; i = ++l) {
              color[i] = u.randomInt(min, max);
            }
          }
        }
        return new Color(color);
      }

      // Constructs the ABM.Color object.

      // Accepts a name, hex string, or rgb array.

      constructor(colorIn) {
        var color;
        color = colorIn;
        if (!u.isArray(color)) {
          color = ABM.Color.fromName(colorIn) || ABM.Color.fromHex(colorIn);
          if (!u.isArray(color)) {
            u.error("unless you're using basic colors, specify an rgb array [nr, nr, nr]");
          }
        }
        super();
        Array.prototype.push.apply(this, color);
      }

      // Return new color, c, by scaling each value of the rgb color max.

      fraction(fraction) {
        var color, k, len, ref, value;
        color = [];
        ref = this;
        for (k = 0, len = ref.length; k < len; k++) {
          value = ref[k];
          color.push(u.clamp(Math.round(value * fraction), 0, 255));
        }
        return new Color(color);
      }

      // Returns a new color, lightened with float fraction of 0..255.

      brighten(fraction) {
        var color, k, len, ref, value;
        color = [];
        ref = this;
        for (k = 0, len = ref.length; k < len; k++) {
          value = ref[k];
          color.push(u.clamp(Math.round(value + fraction * 255), 0, 255));
        }
        return new Color(color);
      }

      // Return HTML color as used by canvas element. Can include Alpha.

      rgbString() {
        if (this._rgbString == null) {
          if ((this[3] != null) && this[3] > 1) {
            u.error("alpha > 1");
          }
          if (this[3] != null) {
            this._rgbString = `rgba(${this[0]},${this[1]},${this[2]},${this[3]})`;
          } else {
            this._rgbString = `rgb(${this[0]},${this[1]},${this[2]})`;
          }
        }
        return this._rgbString;
      }

      // Compare two colors. Alas, there is no array.Equal operator.

      equals(color2) {
        return this.toString() === color2.toString();
      }

    };

    Color.COLORS = {
      aliceblue: [240, 248, 255],
      antiquewhite: [250, 235, 215],
      aqua: [0, 255, 255],
      aquamarine: [127, 255, 212],
      azure: [240, 255, 255],
      beige: [245, 245, 220],
      bisque: [255, 228, 196],
      black: [0, 0, 0],
      blanchedalmond: [255, 235, 205],
      blue: [0, 0, 255],
      blueviolet: [138, 43, 226],
      brown: [165, 42, 42],
      burlywood: [222, 184, 135],
      cadetblue: [95, 158, 160],
      chartreuse: [127, 255, 0],
      chocolate: [210, 105, 30],
      coral: [255, 127, 80],
      cornflowerblue: [100, 149, 237],
      cornsilk: [255, 248, 220],
      crimson: [220, 20, 60],
      cyan: [0, 255, 255],
      darkblue: [0, 0, 139],
      darkcyan: [0, 139, 139],
      darkgoldenrod: [184, 134, 11],
      darkgray: [169, 169, 169],
      darkgreen: [0, 100, 0],
      darkkhaki: [189, 183, 107],
      darkmagenta: [139, 0, 139],
      darkolivegreen: [85, 107, 47],
      darkorange: [255, 140, 0],
      darkorchid: [153, 50, 204],
      darkred: [139, 0, 0],
      darksalmon: [233, 150, 122],
      darkseagreen: [143, 188, 143],
      darkslateblue: [72, 61, 139],
      darkslategray: [47, 79, 79],
      darkturquoise: [0, 206, 209],
      darkviolet: [148, 0, 211],
      deeppink: [255, 20, 147],
      deepskyblue: [0, 191, 255],
      dimgray: [105, 105, 105],
      dodgerblue: [30, 144, 255],
      firebrick: [178, 34, 34],
      floralwhite: [255, 250, 240],
      forestgreen: [34, 139, 34],
      fuchsia: [255, 0, 255],
      gainsboro: [220, 220, 220],
      ghostwhite: [248, 248, 255],
      gold: [255, 215, 0],
      goldenrod: [218, 165, 32],
      gray: [128, 128, 128],
      green: [0, 128, 0],
      greenyellow: [173, 255, 47],
      honeydew: [240, 255, 240],
      hotpink: [255, 105, 180],
      indianred: [205, 92, 92],
      indigo: [75, 0, 130],
      ivory: [255, 255, 240],
      khaki: [240, 230, 140],
      lavender: [230, 230, 250],
      lavenderblush: [255, 240, 245],
      lawngreen: [124, 252, 0],
      lemonchiffon: [255, 250, 205],
      lightblue: [173, 216, 230],
      lightcoral: [240, 128, 128],
      lightcyan: [224, 255, 255],
      lightgoldenrodyellow: [250, 250, 210],
      lightgray: [211, 211, 211],
      lightgreen: [144, 238, 144],
      lightpink: [255, 182, 193],
      lightsalmon: [255, 160, 122],
      lightseagreen: [32, 178, 170],
      lightskyblue: [135, 206, 250],
      lightslategray: [119, 136, 153],
      lightsteelblue: [176, 196, 222],
      lightyellow: [255, 255, 224],
      lime: [0, 255, 0],
      limegreen: [50, 205, 50],
      linen: [250, 240, 230],
      magenta: [255, 0, 255],
      maroon: [128, 0, 0],
      mediumaquamarine: [102, 205, 170],
      mediumblue: [0, 0, 205],
      mediumorchid: [186, 85, 211],
      mediumpurple: [147, 112, 219],
      mediumseagreen: [60, 179, 113],
      mediumslateblue: [123, 104, 238],
      mediumspringgreen: [0, 250, 154],
      mediumturquoise: [72, 209, 204],
      mediumvioletred: [199, 21, 133],
      midnightblue: [25, 25, 112],
      mintcream: [245, 255, 250],
      mistyrose: [255, 228, 225],
      moccasin: [255, 228, 181],
      navajowhite: [255, 222, 173],
      navy: [0, 0, 128],
      oldlace: [253, 245, 230],
      olive: [128, 128, 0],
      olivedrab: [107, 142, 35],
      orange: [255, 165, 0],
      orangered: [255, 69, 0],
      orchid: [218, 112, 214],
      palegoldenrod: [238, 232, 170],
      palegreen: [152, 251, 152],
      paleturquoise: [175, 238, 238],
      palevioletred: [219, 112, 147],
      papayawhip: [255, 239, 213],
      peachpuff: [255, 218, 185],
      peru: [205, 133, 63],
      pink: [255, 192, 203],
      plum: [221, 160, 221],
      powderblue: [176, 224, 230],
      purple: [128, 0, 128],
      red: [255, 0, 0],
      rosybrown: [188, 143, 143],
      royalblue: [65, 105, 225],
      saddlebrown: [139, 69, 19],
      salmon: [250, 128, 114],
      sandybrown: [244, 164, 96],
      seagreen: [46, 139, 87],
      seashell: [255, 245, 238],
      sienna: [160, 82, 45],
      silver: [192, 192, 192],
      skyblue: [135, 206, 235],
      slateblue: [106, 90, 205],
      slategray: [112, 128, 144],
      snow: [255, 250, 250],
      springgreen: [0, 255, 127],
      steelblue: [70, 130, 180],
      tan: [210, 180, 140],
      teal: [0, 128, 128],
      thistle: [216, 191, 216],
      tomato: [255, 99, 71],
      turquoise: [64, 224, 208],
      violet: [238, 130, 238],
      wheat: [245, 222, 179],
      white: [255, 255, 255],
      whitesmoke: [245, 245, 245],
      yellow: [255, 255, 0],
      yellowgreen: [154, 205, 50]
    };

    Color._color_list = [];

    Color._color_cache = {};

    return Color;

  }).call(this);

  ref = ABM.Color.COLORS;
  for (name in ref) {
    array = ref[name];
    ABM.Color[name] = ABM.Color.from(array);
  }

  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

  // Color is added as an util.

  ABM.util.color = ABM.Color;

  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

    // A Set is an array, with some agent/patch/link specific helper methods.

  // It is a subclass of `ABM.Array` and is the base class for `ABM.BreedSet`.
  ABM.Set = class Set extends ABM.Array {
    // `from` is a static wrapper function converting an array into
    // an `@model.Set`

    // It gains access to all the methods below. Ex:

    //     array = [1, 2, 3]
    //     @model.Set.from(array)
    //     randomNr = array.random()

    static from(array, setType) {
      var ref1;
      if (this.model != null) {
        setType || (setType = this.model.Set);
      } else {
        setType || (setType = ABM.Set);
      }
      array.__proto__ = (ref1 = setType.prototype) != null ? ref1 : setType.constructor.prototype;
      return array;
    }

    // The static `@model.Set.from` as a method.

    // Used by methods creating new sets.

    // In the examples below, we'll use an array of primitive agent objects
    // with three fields: id, x, y.

    //     AS = for i in [1..5] # long form comprehension
    //       {id:i, x:u.randomInt(10), y:u.randomInt(10)}
    //     @model.Set.from AS # Convert AS to Set in place
    //        [{id: 1, x: 0, y: 1}, {id: 2, x: 8, y: 0}, {id: 3, x: 6, y: 4},
    //         {id: 4, x: 1, y: 3}, {id: 5, x: 1, y: 1}]

    from(array, setType = this) {
      return this.model.Set.from(array, setType); // setType = @model.Set
    }

    // TODO see if can be removed

      // Set the default value of an agent class, return agentset

    setDefault(name, value) {
      this.agentClass.prototype[name] = value;
      return this;
    }

    // Return all agents that are not of the given breeds argument.
    // Breeds is a string of space separated names:

    //     @patches.exclude "roads houses"

    exclude(breeds) {
      var o;
      breeds = breeds.split(" ");
      return this.from((function() {
        var k, len, ref1, ref2, results;
        ref1 = this;
        results = [];
        for (k = 0, len = ref1.length; k < len; k++) {
          o = ref1[k];
          if (ref2 = o.breed.name, indexOf.call(breeds, ref2) < 0) {
            results.push(o);
          }
        }
        return results;
      }).call(this));
    }

    // ### Drawing

      // For agentsets whose agents have a `draw` method. Clears the
    // graphics context (transparent), then calls each agent's
    // draw(context) method.

    draw(context) {
      var k, len, object, ref1;
      u.clearContext(context);
      ref1 = this;
      for (k = 0, len = ref1.length; k < len; k++) {
        object = ref1[k];
        if (!object.hidden) {
          object.draw(context);
        }
      }
      return null;
    }

    // Show/Hide all of an agentset or breed.

    // To show/hide an individual object, set its prototype: o.hidden = bool

    show() {
      var k, len, object, ref1;
      ref1 = this;
      for (k = 0, len = ref1.length; k < len; k++) {
        object = ref1[k];
        object.hidden = false;
      }
      return this.draw(this.model.contexts[this.name]);
    }

    hide() {
      var k, len, object, ref1;
      ref1 = this;
      for (k = 0, len = ref1.length; k < len; k++) {
        object = ref1[k];
        object.hidden = true;
      }
      return this.draw(this.model.contexts[this.name]);
    }

    // ### Location/radius

      // Return all agents within d distance from given object.

    inRadius(point, options) { // for any objects w / x, y
      var entity, inner, k, len, ref1;
      inner = new this.model.Set();
      ref1 = this;
      for (k = 0, len = ref1.length; k < len; k++) {
        entity = ref1[k];
        if (entity.distance(point) <= options.radius) {
          inner.push(entity);
        }
      }
      return inner;
    }

    // As above, but returns agents also limited to the angle `cone`
    // around a `heading` from point.

    inCone(point, options) {
      var entity, inner, k, len, ref1;
      inner = new this.model.Set();
      ref1 = this;
      for (k = 0, len = ref1.length; k < len; k++) {
        entity = ref1[k];
        if (u.inCone(options.heading, options.cone, options.radius, point, entity.position, this.model.patches)) {
          inner.push(entity);
        }
      }
      return inner;
    }

  };

  ABM.BreedSet = (function() {
    // AgentBase is Free Software, available under GPL v3 or any later version.
    // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
    // AgentBase (c) 2014, Wybo Wiersma.

      // Instances of the agentClass are created by the `create` factory
    // method of the BreedSet.

    // It is a subclass of `ABM.Set` and is the base class for `Patches`,
    // `Agents`, and `Links`. A Set keeps track of all its created agent
    // instances. It also provides, much like the ABM.Array class, some
    // agent-related methods shared by all subclasses.

    // A model contains three BreedSets:

    // * `patches`: the model's "world" grid
    // * `agents`: the model's agents living on the patches
    // * `links`: the network links connecting agent pairs

    // See NetLogo [documentation](http://ccl.northwestern.edu/netlogo/docs/)
    // for explanation of the overall semantics of Agent Based Modeling
    // used by Sets as well as Patches, Agents, and Links.

    // Because we are an array subset, @[i] == this[i] == agentset[i]
    class BreedSet extends ABM.Set {
      // ### Constructor and add/remove agents.

        // Create an empty `Set` and initialize the `ID` counter for push().
      // If mainSet is supplied, the new agentset is a sub-array of mainSet.
      // This sub-array feature is how breeds are managed, see class `Model`.

      constructor(agentClass, name, mainSet) {
        super();
        this.agentClass = agentClass;
        this.name = name;
        this.mainSet = mainSet;
        if (this.mainSet == null) {
          // Do not set breeds & ID if I'm a subset
          this.breeds = [];
          this.ID = 0;
        }
        this.agentClass.prototype.breed = this; // let the breed know I'm it's agentSet
      }

      
        // Abstract method used by subclasses to create and add their instances.

      create() {}

      // Pushes an agent to the list. Only used by agentset factory
      // methods. Adds the `id` property to all agents and increments it.

      // Returns the object for chaining.

      // By "agent" we mean an instance of `Patch`, `Agent` and `Link` and their breeds.

      push(...object) {
        var item, k, len;
        if (object.length > 1) {
          for (k = 0, len = object.length; k < len; k++) {
            item = object[k];
            this.push(item);
          }
        } else {
          object = object[0];
          this._push(object);
          if (this.mainSet != null) {
            this.mainSet.push(object);
          } else {
            if (object.id != null) {
              if ((object.breed != null) && object.breed.name === !this.name) {
                object.id = this.ID++;
              }
            } else {
              object.id = this.ID++;
            }
          }
        }
        return object;
      }

      // Remove an agent from the agentset, returning the agentset.
      // Note this does not change delete id or change the set's ID, thus
      // an agentset can have gaps in terms of their id's.

      //     AS.remove(AS[3]) # [{id: 0, x: 0, y: 1}, {id: 1, x: 8, y: 0},
      //                         {id: 2, x: 6, y: 4}, {id: 4, x: 1, y: 1}]
      remove(object) {
        if (this.mainSet != null) {
          this.mainSet.remove(object);
        }
        u.array.remove(this, object);
        return this;
      }

      pop() {
        var object;
        object = this.last();
        this.remove(object);
        return object;
      }

      // Move an agent from its BreedSet to be in this BreedSet.

      reBreed(agent) {
        var key, proto, value;
        agent.breed.remove(agent);
        this.push(agent);
        proto = agent.__proto__ = this.agentClass.prototype;
        for (key in agent) {
          if (!hasProp.call(agent, key)) continue;
          value = agent[key];
          if (proto[key] != null) {
            delete agent[key];
          }
        }
        return agent;
      }

    };

    // The original Array push, for use by our push below.

    BreedSet.prototype._push = Array.prototype.push;

    return BreedSet;

  }).call(this);

  ABM.Agent = (function() {
    // AgentBase is Free Software, available under GPL v3 or any later version.
    // original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
    // AgentBase (c) 2014, Wybo Wiersma.

      // Agent instances represent the dynamic, behavioral element of the ABM. Each agent
    // knows the patch it is on, and interacts with that and other patches, as well as
    // other agents.

    class Agent {
      // Initializes instance variables.

      // Called by BreedSet create factory, not user.

      constructor() {
        this.position = {
          x: 0,
          y: 0
        };
        if (this.color == null) {
          this.color = ABM.Color.random(); // promote color if default not set
        }
        if (this.heading == null) {
          this.heading = u.randomFloat(Math.PI * 2);
        }
        this.links = new ABM.Array();
        this.moveTo(this.position);
      }

      // ### Strings

        // Return a string representation of the agent.

      toString() {
        var position;
        if (this.position) {
          position = `position: {x: ${this.position.x.toFixed(2)}, y: ${this.position.y.toFixed(2)}}`;
        } else {
          position = `position: ${this.position}`;
        }
        return `{id: ${this.id}, ${position}, c: ${this.color},` + ` h: ${this.heading.toFixed(2)}/${Math.round(u.radiansToDegrees(this.heading))}}`;
      }

      // ### Movement and space

        // Place the agent at the given patch/agent location.

      // Place the agent at the given point (floats) in patch coordinates using
      // patch topology (isTorus).

      moveTo(point) {
        var drawing, oldPatch, x0, y0;
        if (this.penDown) {
          [x0, y0] = [this.position.x, this.position.y];
        }
        this.position = this.model.patches.coordinate(point);
        oldPatch = this.patch;
        this.patch = this.model.patches.patch(this.position);
        if (oldPatch) {
          oldPatch.agents.remove(this);
        }
        if (this.patch) {
          this.patch.agents.push(this);
        }
        if (this.penDown) {
          drawing = this.model.drawing;
          drawing.strokeStyle = this.color.rgbString();
          drawing.lineWidth = this.model.patches.fromBits(this.penSize);
          drawing.beginPath();
          drawing.moveTo(x0, y0);
          drawing.lineTo(this.position.x, this.position.y); // REMIND: euclidean
          return drawing.stroke();
        }
      }

      // Moves the agent off the grid, making him lose his patch.

      moveOff() {
        if (this.patch) {
          this.patch.agents.remove(this);
        }
        return this.patch = this.position = null;
      }

      // Move forward (along heading) by distance units (patch coordinates),
      // using patch topology (isTorus).

      forward(distance = 1, options = {}) {
        var x, y;
        x = this.position.x + distance * Math.cos(this.heading);
        y = this.position.y + distance * Math.sin(this.heading);
        if (options.snap) {
          return this.moveTo({
            x: Math.round(x),
            y: Math.round(y)
          });
        } else {
          return this.moveTo({
            x: x,
            y: y
          });
        }
      }

      // Change current heading by radians.

      // Pass a number in radians which can be + (left) or - (right).

      // Or pass {left: <number>} or {right: <number>} to specify a
      // direction in a more legible way.

      rotate(options) {
        if (u.isNumber(options)) {
          return this.heading = u.wrap(this.heading + options, 0, Math.PI * 2); // returns new h
        } else if (options.right) {
          return this.rotate(options.right * -1);
        } else {
          return this.rotate(options.left);
        }
      }

      // Set heading towards given agent/patch using patch topology.

      face(point) {
        return this.heading = u.angle(this.position, point, this.model.patches);
      }

      // Return distance in patch coordinates from me to given agent/patch
      // using patch topology (isTorus).

      // Pass {euclidian: true} for always euclidian distance, and 
      // {dimension: true} for max distance along one dimension.

      distance(point, options) { // o any object w/ x, y, patch or agent
        return u.distance(this.position, point, this.model.patches, options);
      }

      // Returns the neighbors (agents) of this agent.

      neighbors(options) {
        var neighbors, square;
        if (options == null) {
          options = 1;
        }
        if (u.isNumber(options)) {
          options = {
            range: options
          };
        }
        if (!options.meToo) {
          options = u.merge(options, {
            meToo: true,
            not: this
          });
        }
        if (!this.patch) { // not on the map
          return new this.model.Set();
        } else {
          if (options.radius) {
            square = this.patch.neighborAgents(options.radius);
            if (options.cone) {
              if (options.heading == null) {
                options.heading = this.heading;
              }
              // adopt heading unless explicitly given
              neighbors = square.inCone(this.position, options);
            } else {
              neighbors = square.inRadius(this.position, options);
            }
          } else {
            neighbors = this.patch.neighborAgents(options);
          }
          return neighbors;
        }
      }

      // ### Life and death

        // Remove myself from the model. Includes removing myself from the
      // agents agentset and removing any links I may have.

      die() {
        var k, link, ref1;
        this.breed.remove(this);
        ref1 = this.links;
        for (k = ref1.length - 1; k >= 0; k += -1) {
          link = ref1[k];
          link.die();
        }
        this.moveOff();
        return null;
      }

      // Factory: create num new agents at this agents location. The optional init
      // proc is called on the new agent after inserting in its agentSet.

      hatch(number = 1, breed = this.model.agents, init = function() {}) {
        return breed.create(number, (agent) => { // fat arrow so that @ = this agent
          var key, ref1, value;
          agent.moveTo(this.position); // for side effects like patches.agents
          ref1 = this;
          for (key in ref1) {
            if (!hasProp.call(ref1, key)) continue;
            value = ref1[key];
            if (key !== "id") {
              agent[key] = value;
            }
          }
          init(agent); // Important: init called after object inserted in agent set
          return agent;
        });
      }

      // ### Links

        // Return other end of the link.

      otherEnd(link) {
        if (link.from === this) {
          return link.to;
        } else {
          return link.from;
        }
      }

      // Return links where I am the "from" agent in links.create.

      outLinks() {
        var k, len, link, ref1, results;
        ref1 = this.links;
        results = [];
        for (k = 0, len = ref1.length; k < len; k++) {
          link = ref1[k];
          if (link.from === this) {
            results.push(link);
          }
        }
        return results;
      }

      // Return links where I am the "to" agent in links.create.

      inLinks() {
        var k, len, link, ref1, results;
        ref1 = this.links;
        results = [];
        for (k = 0, len = ref1.length; k < len; k++) {
          link = ref1[k];
          if (link.to === this) {
            results.push(link);
          }
        }
        return results;
      }

      // All agents linked to me.

      linkNeighbors() {
        var k, len, link, ref1;
        array = new ABM.Array();
        ref1 = this.links;
        for (k = 0, len = ref1.length; k < len; k++) {
          link = ref1[k];
          array.push(this.otherEnd(link));
        }
        return array.uniq();
      }

      // The other end of myInLinks.

      inLinkNeighbors() {
        var k, len, link, ref1;
        array = new ABM.Array();
        ref1 = this.inLinks();
        for (k = 0, len = ref1.length; k < len; k++) {
          link = ref1[k];
          array.push(link.from);
        }
        return array.uniq();
      }

      // The other end of myOutinks.

      outLinkNeighbors() {
        var k, len, link, ref1;
        array = new ABM.Array();
        ref1 = this.outLinks();
        for (k = 0, len = ref1.length; k < len; k++) {
          link = ref1[k];
          array.push(link.to);
        }
        return array.uniq();
      }

      // ### Drawing

        // Draw the agent, instanciating a sprite if required.

      draw(context) {
        var radians, shape, x, y;
        if (this.patch === null) {
          return;
        }
        shape = u.shapes[this.shape];
        if (shape.rotate) {
          radians = this.heading;
        } else {
          radians = 0;
        }
        if ((this.sprite != null) || this.breed.useSprites) {
          if (this.sprite == null) {
            this.setSprite(); // lazy evaluation of useSprites
          }
          u.shapes.drawSprite(context, this.sprite, this.position.x, this.position.y, this.size, radians);
        } else {
          u.shapes.draw(context, shape, this.position.x, this.position.y, this.size, radians, this.color, this.strokeColor);
        }
        if (this.label != null) {
          [x, y] = this.model.patches.patchXYtoPixelXY(this.position.x, this.position.y);
          return u.contextDrawText(context, this.label, x + this.labelOffset.x, y + this.labelOffset.y, this.labelColor);
        }
      }

      // Set an individual agent's sprite, synching its color, shape, size.

      setSprite(sprite) {
        if (sprite != null) {
          this.sprite = sprite;
          this.color = sprite.color;
          this.strokeColor = sprite.strokeColor;
          this.shape = sprite.shape;
          return this.size = sprite.size;
        } else {
          if (this.color == null) {
            this.color = ABM.Color.random();
          }
          return this.sprite = u.shapes.shapeToSprite(this.shape, this.color, this.model.patches.toBits(this.size), this.strokeColor);
        }
      }

      // Draw the agent on the drawing layer, leaving permanent image.

      stamp() {
        return this.draw(this.model.drawing);
      }

    };

    // Unique ID, set by BreedSet create() factory method.
    Agent.prototype.id = null;

    // The BreedSet this agent belongs to.
    Agent.prototype.breed = null;

    // Position on the patch grid, hash with patch coordinates {x: some
    // float, y: float}.
    Agent.prototype.position = null;

    // The patch the agent is on.
    Agent.prototype.patch = null;

    // Agents' size in patch coordinates.
    Agent.prototype.size = 1;

    // The color of the agent, defaults to ABM.Color.random().
    Agent.prototype.color = null;

    // Color of the border of the agent.
    Agent.prototype.strokeColor = null;

    // The shape name of the agent.
    Agent.prototype.shape = "default";

    // Whether or not to draw this agent.
    Agent.prototype.hidden = false;

    // Text for a label.
    Agent.prototype.label = null;

    // The color of the label.
    Agent.prototype.labelColor = u.color.black;

    // The x, y offset of the label.
    Agent.prototype.labelOffset = {
      x: 0,
      y: 0
    };

    // If my pen is down, I draw my path between changes in x, y.
    Agent.prototype.penDown = false;

    // The pen thickness in pixels.
    Agent.prototype.penSize = 1;

    // The direction the agent is pointed in, in radians.
    Agent.prototype.heading = null;

    // Sprite image of the agent, for optimized drawing.
    Agent.prototype.sprite = null;

    // Array of links to/from the agent as an endpoint.
    Agent.prototype.links = null;

    return Agent;

  }).call(this);

  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

    // Agents is a subclass of BreedSet which creates and stores instances
  // of Agent.

  ABM.Agents = class Agents extends ABM.BreedSet {
    // Creates the empty Set instance and installs the agentClass (breed)
    // variable shared by all the Agents in this set.

    constructor() { // agentClass, name, mainSet
      super(...arguments); // call super with all the args I was called with
      this.useSprites = false;
    }

    // Use sprites rather than drawing.

    setUseSprites(useSprites = true) {
      this.useSprites = useSprites;
    }

    // TODO make default

      // Filter to return all instances of this breed. Note: if used by
    // the mainSet, returns just the agents that are not subclassed breeds.

    in(agents) {
      var agent, k, len;
      array = [];
      for (k = 0, len = agents.length; k < len; k++) {
        agent = agents[k];
        if (agent.breed === this) {
          array.push(agent);
        }
      }
      return this.from(array);
    }

    // Factory: create num new agents stored in this agentset. The optional init
    // proc is called on the new agent after inserting in its agentSet.

    create(num, initialize = function() {}) { // returns array of new agents too
      var i, k, object, ref1;
// too tricky?
      for (i = k = 1, ref1 = num; k <= ref1; i = k += 1) {
        object = new this.agentClass();
        this.push(object);
        initialize(object);
      }
      return this;
    }

    // Remove all agents from set via agent.die()

    clear() {
      while (this.any()) {
        this.last().die();
      }
      // Called in reverse order to optimize list restructuring.
      return null; // tricky, each die modifies list
    }

    
      // Return the members of this agentset that are neighbors of agent
    // using patch topology.

    neighboring(agent, rangeOptions) {
      array = agent.neighbors(rangeOptions);
      return this.in(array);
    }

    // Circle Layout: position the agents in the list in an equally
    // spaced circle of the given radius, with the initial agent at the
    // given start angle (default to pi / 2 or "up") and in the +1 or -1
    // direction (counder clockwise or clockwise) defaulting to -1
    // (clockwise).

    formCircle(radius, startAngle = Math.PI / 2, direction = -1) {
      var agent, dTheta, i, k, len, ref1;
      dTheta = 2 * Math.PI / this.length;
      ref1 = this;
      for (i = k = 0, len = ref1.length; k < len; i = ++k) {
        agent = ref1[i];
        agent.moveTo({
          x: 0,
          y: 0
        });
        agent.heading = startAngle + direction * dTheta * i;
        agent.forward(radius);
      }
      return null;
    }

  };

  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

    // Because not all models have the same amimator requirements, this
  // provides a class for customization. See these URLs for more info:

  // * [JavaScript timers doc](https://developer.mozilla.org/en-US/docs/JavaScript/Timers)
  // * [Using timers & requestAnimationFrame together](http://goo.gl/ymEEX)
  // * [John Resig on timers](http://goo.gl/9Q3q)
  // * [jsFiddle setTimeout vs rAF](http://jsfiddle.net/calpo/H7EEE/)
  // * [Timeout tutorial](http://javascript.info/tutorial/settimeout-setinterval)
  // * [Events and timing in depth](http://javascript.info/tutorial/events-and-timing-depth)
  ABM.Animator = class Animator {
    // Create initial animator for the model, specifying default rate (fps) and multiStep.
    // If multiStep, run the draw() and step() methods separately by draw() using
    // requestAnimationFrame and step() using setTimeout.

    constructor(rate1 = 30, multiStep = this.model.isHeadless) {
      // Animation via setTimeout and requestAnimationFrame.

      this.animateSteps = this.animateSteps.bind(this);
      this.animateDraws = this.animateDraws.bind(this);
      this.rate = rate1;
      this.multiStep = multiStep;
      this.reset();
    }

    // Adjust animator. Call before model.start() in setup() to change
    // default settings.

    setRate(rate1, multiStep = this.model.isHeadless) {
      this.rate = rate1;
      this.multiStep = multiStep;
      return this.resetTimes(); // Change rate while running?
    }

    
      // Starts model.

    start() {
      if (!this.stopped) { // avoid multiple animates
        return;
      }
      this.resetTimes();
      this.stopped = false;
      return this.animate();
    }

    // Stops the model, used for debugging and resetting model.

    stop() {
      this.stopped = true;
      if (this.animatorHandle != null) {
        cancelAnimationFrame(this.animatorHandle);
      }
      if (this.timeoutHandle != null) {
        clearTimeout(this.timeoutHandle);
      }
      if (this.intervalHandle != null) {
        clearInterval(this.intervalHandle);
      }
      return this.animatorHandle = this.timerHandle = this.intervalHandle = null;
    }

    // Internal util: reset time instance variables.

    resetTimes() {
      this.startMS = this.now();
      this.startTick = this.ticks;
      return this.startDraw = this.draws;
    }

    // Reset used by model.reset when resetting model.

    reset() {
      this.stop();
      return this.ticks = this.draws = 0;
    }

    // Two handlers used by animation loop.

    step() {
      this.ticks++;
      return this.model.step();
    }

    draw() {
      this.draws++;
      return this.model.draw();
    }

    // Step and draw the model once, mainly used for debugging.

    once() {
      this.step();
      if (!this.model.isHeadless) {
        return this.draw();
      }
    }

    // Get current time, with high resolution timer if available.

    now() {
      return (typeof performance !== "undefined" && performance !== null ? performance : Date).now();
    }

    // Time in ms since starting animator.

    ms() {
      return this.now() - this.startMS;
    }

    // Get ticks/draws per second. They will differ if multiStep. The
    // "if" is to avoid from ms=0.

    ticksPerSec() {
      var elapsed;
      elapsed = this.ticks - this.startTick;
      if (elapsed === 0) {
        return 0;
      } else {
        return Math.round(elapsed * 1000 / this.ms());
      }
    }

    drawsPerSec() {
      var elapsed;
      elapsed = this.draws - this.startDraw;
      if (elapsed === 0) {
        return 0;
      } else {
        return Math.round(elapsed * 1000 / this.ms());
      }
    }

    // Return a status string for debugging and logging performance.

    toString() {
      return `ticks: ${this.ticks}, draws: ${this.draws}, rate: ${this.rate} ` + `tps/dps: ${this.ticksPerSec()}/${this.drawsPerSec()}`;
    }

    animateSteps() {
      this.step();
      if (!this.stopped) {
        return this.timeoutHandle = setTimeout(this.animateSteps, 10);
      }
    }

    animateDraws() {
      if (this.model.isHeadless) { // Use rAF when headless wants to be throttled.
        if (this.ticksPerSec() < this.rate) {
          this.step();
        }
      } else if (this.drawsPerSec() < this.rate) { // throttle drawing to @rate
        if (!this.multiStep) {
          this.step();
        }
        this.draw();
      }
      if (!this.stopped) {
        return this.animatorHandle = requestAnimationFrame(this.animateDraws);
      }
    }

    animate() {
      if (this.multiStep) {
        this.animateSteps();
      }
      if (!(this.model.isHeadless && this.multiStep)) {
        return this.animateDraws();
      }
    }

  };

  ABM.Link = (function() {
    // AgentBase is Free Software, available under GPL v3 or any later version.
    // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
    // AgentBase (c) 2014, Wybo Wiersma.

      // Link connects two agent endpoints for graph modeling.

    class Link {
      // Initializes instance variables.

      constructor(from1, to1) {
        this.from = from1;
        this.to = to1;
        this.from.links.push(this);
        this.to.links.push(this);
      }

      // Remove this link from the agent set.

      die() {
        this.breed.remove(this);
        this.from.links.remove(this);
        this.to.links.remove(this);
        return null;
      }

      // Return the two endpoints of this link.

      bothEnds() {
        return new ABM.Array(this.from, this.to);
      }

      // Return the distance between the endpoints with the current topology.

      length() {
        return this.from.distance(this.to.position);
      }

      // Return the other end of the link, given an endpoint agent.

      // Assumes the given input *is* one of the link endpoint pairs!

      otherEnd(agent) {
        if (this.from === agent) {
          return this.to;
        } else {
          return this.from;
        }
      }

      // Draw a line between the two endpoints. Draws "around" the
      // torus if appropriate using two lines. As with Agent.draw,
      // is called with patch coordinate transform installed.

      draw(context) {
        var point, x, x0, y, y0;
        context.save();
        context.strokeStyle = this.color.rgbString();
        context.lineWidth = this.model.patches.fromBits(this.thickness);
        context.beginPath();
        if (!this.model.patches.isTorus) {
          context.moveTo(this.from.position.x, this.from.position.y);
          context.lineTo(this.to.position.x, this.to.position.y);
        } else {
          point = u.closestTorusPoint(this.from.position, this.to.position, this.model.patches.width, this.model.patches.height);
          context.moveTo(this.from.position.x, this.from.position.y);
          context.lineTo(point.x, point.y);
          if (point.x !== this.to.position.x || point.y !== this.to.position.y) {
            point = u.closestTorusPoint(this.to.position, this.from.position, this.model.patches.width, this.model.patches.height);
            context.moveTo(this.to.position.x, this.to.position.y);
            context.lineTo(point.x, point.y);
          }
        }
        context.closePath();
        context.stroke();
        context.restore();
        if (this.label != null) {
          x0 = u.linearInterpolate(this.from.position.x, this.to.position.x, .5);
          y0 = u.linearInterpolate(this.from.position.y, this.to.position.y, .5);
          [x, y] = this.model.patches.patchXYtoPixelXY(x0, y0);
          return u.contextDrawText(context, this.label, x + this.labelOffset[0], y + this.labelOffset[1], this.labelColor);
        }
      }

    };

    // Unique ID, set by BreedSet create() factory method.
    Link.prototype.id = null;

    // The BreedSet this agent belongs to.
    Link.prototype.breed = null;

    // My two endpoints, using agents. The first one.
    Link.prototype.from = null;

    // The second endpoint.
    Link.prototype.to = null;

    // The links' color, an RGB array. Defaults to light gray.
    Link.prototype.color = u.color.lightgray;

    // Thickness in pixels of the link.
    Link.prototype.thickness = 2;

    // Whether or not to draw this link.
    Link.prototype.hidden = false;

    // A text label
    Link.prototype.label = null;

    // The color of the label text.
    Link.prototype.labelColor = u.color.black;

    // The x, y offset of the label.
    Link.prototype.labelOffset = {
      x: 0,
      y: 0
    };

    return Link;

  }).call(this);

  // AgentBase is Free Software, available under GPL v3 or any later version.
  // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
  // AgentBase (c) 2014, Wybo Wiersma.

    // Links is a subclass of BreedSet which stores instances of Link.

  ABM.Links = class Links extends ABM.BreedSet {
    // Constructor: super creates the empty Set instance and installs the
    // agentClass (breed) variable shared by all the Links in this set.

    constructor() { // agentClass, name, mainSet
      super(...arguments); // call super with all the args I was called with
    }

    
      // Factory: Add 1 or more links from the from agent to the to
    // agent(s) which can be a single agent or an array of agents. The
    // optional init proc is called on the new link after inserting in
    // the agentSet.

    // Returns array of new links.

    create(from, toAgentOrAgents, initialize = function() {}) {
      var k, len, object, to, toAgents;
      if (u.isArray(toAgentOrAgents)) {
        toAgents = toAgentOrAgents;
      } else {
        toAgents = [toAgentOrAgents];
      }
      for (k = 0, len = toAgents.length; k < len; k++) {
        to = toAgents[k];
        object = new this.agentClass(from, to);
        this.push(object);
        initialize(object);
      }
      return this;
    }

    // Remove all links from set via link.die()

    clear() {
      while (this.any()) {
        this.last().die();
      }
      // Called in reverse order to optimize list restructuring.
      return null; // tricky, each die modifies list
    }

    
      // Return all the nodes in this agentset, with duplicates included.
    // If 4 links have the same endpoint, it will appear 4 times.

    nodesWithDups() {
      var k, len, link, ref1, set;
      set = new this.model.Set();
      ref1 = this;
      for (k = 0, len = ref1.length; k < len; k++) {
        link = ref1[k];
        set.push(link.from, link.to);
      }
      return set;
    }

    // Returns all the nodes in this agentset with duplicates removed.

    nodes() {
      return this.nodesWithDups().uniq();
    }

  };

  ABM.Model = (function() {
    // AgentBase is Free Software, available under GPL v3 or any later version.
    // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
    // AgentBase (c) 2014, Wybo Wiersma.

      // Model is the control center for our Sets: Patches, Agents and Links.

    // Creating new models is done by subclassing class Model and overriding two
    // virtual/abstract methods: `setup()` and `step()`

    class Model {
      // Constructor:

      // * create agentsets, install them in the models' namespace
      // * create layers/contexts
      // * setup patch coordinate transforms for each layer context
      // * intialize various instance variables
      // * calls `setup` abstract method

      constructor(options) {
        var context, div, isHeadless, key, ref1, value;
        div = options.div;
        isHeadless = options.isHeadless = options.isHeadless || (div == null);
        this.setWorld(options);
        this.contexts = {};
        if (!isHeadless) {
          (this.div = document.getElementById(div)).setAttribute('style', `position:relative; width:${this.world.pxWidth}px; height:${this.world.pxHeight}px`);
          ref1 = this.contextsInit;
          for (key in ref1) {
            if (!hasProp.call(ref1, key)) continue;
            value = ref1[key];
            this.contexts[key] = context = u.createLayer(this.div, this.world.pxWidth, this.world.pxHeight, value.z, value.context);
            if (context.canvas != null) {
              this.setContextTransform(context);
            }
            if (context.canvas != null) {
              context.canvas.style.pointerEvents = 'none';
            }
            u.elementTextParams(context, "10px sans-serif", "center", "middle");
          }
          // One of the layers is used for drawing only, not an agentset:
          this.drawing = this.contexts.drawing;
          this.drawing.clear = () => {
            return u.clearContext(this.drawing);
          };
          // Setup spotlight layer, also not an agentset:
          this.contexts.spotlight.globalCompositeOperation = "xor";
        }
        // Subclasses the classes so they can be modified for this model if needed.
        // Also gives the classes a 'model' attribute that references this model.

        // Going this route rather than class cloning because cloning does not
        // work well for Array subclasses, and because conceptually they
        // are subclasses for this model, not clones.
        this.Patches = this.extendWithModel(this.Patches);
        this.Patch = this.extendWithModel(this.Patch);
        this.Agents = this.extendWithModel(this.Agents);
        this.Agent = this.extendWithModel(this.Agent);
        this.Links = this.extendWithModel(this.Links);
        this.Link = this.extendWithModel(this.Link);
        this.Set = this.extendWithModel(this.Set);
        this.Animator = this.extendWithModel(this.Animator);
        this.animator = new this.Animator();
        // Set drawing controls.  Default to drawing each agentset.
        // Optimization: If any of these is set to false, the associated
        // agentset is drawn only once, remaining static after that.
        this.refreshLinks = this.refreshAgents = this.refreshPatches = true;
        // Initialize agentsets.
        this.patches = new this.Patches(this.Patch, "patches");
        this.agents = new this.Agents(this.Agent, "agents");
        this.links = new this.Links(this.Link, "links");
        // Initialize model global resources
        this.modelReady = false;
        this.globalNames = null;
        this.globalNames = u.ownKeys(this);
        this.globalNames.set = false;
        this.startup();
        u.waitOnFiles(() => {
          this.modelReady = true;
          this.setup();
          if (!this.globalNames.set) {
            return this.globals();
          }
        });
      }

      // Initialize/reset world parameters.

      setWorld(options) {
        var base2, base3, defaults, halfDiameter, key, shift, value, worldDefaults;
        defaults = {
          isHeadless: false, // Applies globally & excludes UI
          Agents: ABM.Agents,
          Agent: ABM.Agent,
          Links: ABM.Links,
          Link: ABM.Link,
          Patches: ABM.Patches,
          Patch: ABM.Patch,
          Set: ABM.Set,
          Animator: ABM.Animator
        };
        worldDefaults = {
          patchSize: 13,
          mapSize: 32,
          isTorus: false,
          min: null,
          max: null
        };
        options = u.merge(defaults, options);
        options = u.merge(worldDefaults, options);
        this.world = {};
        for (key in options) {
          if (!hasProp.call(options, key)) continue;
          value = options[key];
          if (typeof worldDefaults[key] !== 'undefined') {
            this.world[key] = value;
          } else {
            this[key] = value;
          }
        }
        halfDiameter = this.world.mapSize / 2;
        shift = 0;
        this.world.mapSize = null; // not passed on, because optional
        if (Math.floor(halfDiameter) !== halfDiameter) {
          halfDiameter = Math.floor(halfDiameter);
        } else {
          shift = 1;
        }
        if ((base2 = this.world).min == null) {
          base2.min = {
            x: -1 * halfDiameter + shift,
            y: -1 * halfDiameter + shift
          };
        }
        if ((base3 = this.world).max == null) {
          base3.max = {
            x: halfDiameter,
            y: halfDiameter
          };
        }
        this.world.width = this.world.max.x - this.world.min.x + 1;
        this.world.height = this.world.max.y - this.world.min.y + 1;
        this.world.pxWidth = this.world.width * this.world.patchSize;
        this.world.pxHeight = this.world.height * this.world.patchSize;
        this.world.minCoordinate = {
          x: this.world.min.x - .5,
          y: this.world.min.y - .5
        };
        return this.world.maxCoordinate = {
          x: this.world.max.x + .5,
          y: this.world.max.y + .5
        };
      }

      setContextTransform(context) {
        context.canvas.width = this.world.pxWidth;
        context.canvas.height = this.world.pxHeight;
        context.save();
        context.scale(this.world.patchSize, -this.world.patchSize);
        return context.translate(-this.world.minCoordinate.x, -this.world.maxCoordinate.y);
      }

      globals(globalNames) {
        if (globalNames != null) {
          this.globalNames = globalNames;
          return this.globalNames.set = true;
        } else {
          return this.globalNames = u.ownKeys(this).remove(this.globalNames);
        }
      }

      // Add this model to a class's prototype. This is used in
      // the model constructor to create Patch/Patches, Agent/Agents,
      // and Link/Links classes with a built-in reference to their model.

      extendWithModel(original) {
        var extendedClass, model;
        model = this;
        extendedClass = (function() {
          class extendedClass extends original {
            constructor() {
              super(...arguments);
            }

          };

          extendedClass.model = model;

          extendedClass.prototype.model = model;

          return extendedClass;

        }).call(this);
        return extendedClass;
      }

      // ### Optimizations

        // TODO consider whether to keep.

        // Draw patches using scaled image of colors. Note anti-aliasing may
      // occur if browser does not support imageSmoothingEnabled or
      // equivalent.

      setFastPatches() {
        return this.patches.usePixels();
      }

      // Patches are all the same static default color, just "clear" entire
      // canvas.  Don't use if patch breeds have different colors.

      setMonochromePatches() {
        return this.patches.monochrome = true;
      }

      // ### User model creation

        // A user's model is made by subclassing Model and over-riding
      // startup and setup. `super` need not be called.

      // Initialize model resources (images, files) here.
      // Uses util.waitOn so can be be async.

      startup() {} // called by constructor

      
        // Initialize your model variables and defaults here.

      // If async used, make sure step/draw are aware of possible missing
      // data.

      setup() {}

      // Update/step your model here.

      // Called each step of the animation.

      step() {}

      // ### Animation and reset methods

        // Start the animation.

      start() {
        u.waitOn((() => {
          return this.modelReady;
        }), (() => {
          return this.animator.start();
        }));
        this.isRunning = true;
        return this;
      }

      // Stop the animation.

      stop() {
        this.animator.stop();
        this.isRunning = false;
        return this;
      }

      // Stop the animation if it is running, start it if it isn't.

      toggle() {
        if (this.isRunning) {
          return this.stop();
        } else {
          return this.start();
        }
      }

      // Animate once by `step(); draw()`. For UI and debugging from console.
      // Will advance the ticks/draws counters.

      once() {
        if (!this.animator.stopped) {
          this.stop();
        }
        this.animator.once();
        return this;
      }

      // Stop and reset the model.

      reset() {
        this.animator.reset(); // stop & reset ticks/steps counters
        this.isRunning = false;
        this.resetContexts();
        this.patches = new this.Patches(this.Patch, "patches");
        this.agents = new this.Agents(this.Agent, "agents");
        this.links = new this.Links(this.Link, "links");
        // setup reset, possibly null out entries?
        u.shapes.spriteSheets.length = 0;
        return this.setup();
      }

      // Stop and reset the model, then start it again

      restart() {
        this.reset();
        return this.start();
      }

      // Destroys the model.

      destroy() {
        // can be improved
        this.stop();
        this.agents = this.patches = this.links = null;
        return this.resetContexts();
      }

      // ### Reset helper methods.
      resetContexts() {
        var key, ref1, results, value;
        ref1 = this.contexts;
        // clear/resize before agentsets
        results = [];
        for (key in ref1) {
          value = ref1[key];
          if (value.canvas != null) {
            value.restore();
            results.push(this.setContextTransform(value));
          } else {
            results.push(void 0);
          }
        }
        return results;
      }

      // Call the agentset draw methods if either the first draw call or
      // their "refresh" flags are set. The latter are simple optimizations
      // to avoid redrawing the same static scene. Called by animator.

      draw(force = this.animator.stopped) {
        if (force || this.refreshPatches || this.animator.draws === 1) {
          this.patches.draw(this.contexts.patches);
        }
        if (force || this.refreshLinks || this.animator.draws === 1) {
          this.links.draw(this.contexts.links);
        }
        if (force || this.refreshAgents || this.animator.draws === 1) {
          this.agents.draw(this.contexts.agents);
        }
        if (this.spotlightAgent != null) {
          return this.drawSpotlight(this.spotlightAgent.position, this.contexts.spotlight);
        }
      }

      // Creates a spotlight effect on an agent, so we can follow it
      // throughout the model.

      // Usage:

      //     @setSpotlight breed.sample()

      // To draw one of a random breed. Remove spotlight by passing `null`.

      setSpotlight(spotlightAgent) {
        this.spotlightAgent = spotlightAgent;
        console.log(this.spotlightAgent);
        if (this.spotlightAgent == null) {
          return u.clearContext(this.contexts.spotlight);
        }
      }

      // Draws the spotlight.

      drawSpotlight(position, context) {
        u.clearContext(context);
        u.fillContext(context, u.color.from([0, 0, 0, 0.6]));
        context.beginPath();
        context.arc(position.x, position.y, 3, 0, 2 * Math.PI, false);
        return context.fill();
      }

      // ### Breeds

        // Three breed commands:

      //     @patchBreeds ["streets", "buildings"]
      //     @agentBreeds ["embers", "fires"]
      //     @linkBreeds ["spokes", "rims"]

      // will create 6 BreedSets:

      //     @streets and @buildings
      //     @embers and @fires
      //     @spokes and @rims

      // These BreedSets' `create` methods create subclasses of Agent/Link.
      // Use of <breed>.setDefault methods work as for agents/links,
      // creating default values for the breed set:

      //     @embers.setDefault "color", u.color.red

      // ..will set the default color for just the embers.

      createBreeds(list, type, agentClass, breedSet) {
        var breed, breedClass, breeds, className, k, len, resetType, string;
        breeds = [];
        breeds.classes = {};
        breeds.sets = {};
        resetType = false;
        for (k = 0, len = list.length; k < len; k++) {
          string = list[k];
          if (string === type) {
            this[type] = new breedSet(agentClass, string);
          } else {
            className = string.charAt(0).toUpperCase() + string.substr(1);
            breedClass = this[className] = class extends agentClass {};
            breed = this[string] = new breedSet(breedClass, string, agentClass.prototype.breed); // create subset agentSet
            breeds.push(breed);
            breeds.sets[string] = breed;
            breeds.classes[`${string}Class`] = breedClass;
          }
        }
        return this[type].breeds = breeds;
      }

      patchBreeds(list) {
        return this.createBreeds(list, 'patches', this.Patch, this.Patches);
      }

      agentBreeds(list) {
        return this.createBreeds(list, 'agents', this.Agent, this.Agents);
      }

      linkBreeds(list) {
        return this.createBreeds(list, 'links', this.Link, this.Links);
      }

    };

    // Class variable for layers parameters.

    // Can be added to by programmer to modify/create layers, **before**
    // starting your own model.

    Model.prototype.contextsInit = { // Experimental: image:   {z: 15, context: "img"}
      patches: {
        z: 10,
        context: "2d"
      },
      drawing: {
        z: 20,
        context: "2d"
      },
      links: {
        z: 30,
        context: "2d"
      },
      agents: {
        z: 40,
        context: "2d"
      },
      spotlight: {
        z: 50,
        context: "2d"
      }
    };

    return Model;

  }).call(this);

  ABM.Patch = (function() {
    // AgentBase is Free Software, available under GPL v3 or any later version.
    // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
    // AgentBase (c) 2014, Wybo Wiersma.

      // Patch instances represent a rectangle on a grid. They hold variables
    // that are in the patches the agents live on. The set of all patches
    // (@model.patches) is the world on which the agents live and the model
    // runs.

    class Patch {
      // New Patch: Just set position {x: some integer, y: some integer}.

      constructor(position1) {
        this.position = position1;
        this.neighborsCache = {};
        this.agents = new ABM.Array();
      }

      // Returns a string representation of the patch.

      toString() {
        return `{id: ${this.id} position: {x: ${this.position.x}, y: ${this.position.y}}` + `, c: ${this.color.join(", ")}}`;
      }

      // Returns true if the patch is empty.

      empty() {
        return this.agents.empty();
      }

      // Returns true if this patch is on the edge of the grid.

      isOnEdge() {
        return this.position.x === this.breed.min.x || this.position.x === this.breed.max.x || this.position.y === this.breed.min.y || this.position.y === this.breed.max.y;
      }

      // Factory: Create num new agents on this patch. The optional init
      // proc is called on the new agent after inserting in its agentSet.

      sprout(number = 1, breed = this.model.agents, init = function() {}) {
        return breed.create(number, (agent) => { // fat arrow so that @ = this patch
          agent.moveTo(this.position);
          init(agent);
          return agent;
        });
      }

      // Return distance in patch coordinates from me to given agent/patch
      // using patch topology (isTorus).

      // Pass {euclidian: true} for always euclidian distance, and 
      // {dimension: true} for max distance along one dimension.

      distance(point, options) {
        return u.distance(this.position, point, this.model.patches, options);
      }

      // Get neighbors for patch.

      neighbors(options) {
        var cacheKey, neighbors, square;
        if (options == null) {
          options = 1;
        }
        if (u.isNumber(options)) {
          options = {
            range: options
          };
        }
        if ((options.cache == null) || options.cache) {
          cacheKey = JSON.stringify(options);
          neighbors = this.neighborsCache[cacheKey];
        }
        if (neighbors == null) {
          if (options.radius) {
            square = this.neighbors({
              range: options.radius,
              meToo: options.meToo
            }, {
              cache: options.cache
            });
            if (options.cone) {
              neighbors = square.inCone(this.position, options);
              if (!options.cache) {
                cacheKey = null;
              }
            } else {
              // cone has variable heading, better not cache by default
              neighbors = square.inRadius(this.position, options);
            }
          } else if (options.diamond) {
            neighbors = this.diamondNeighbors(options.diamond, options.meToo);
          } else {
            neighbors = this.breed.patchRectangle(this, options.range, options.range, options.meToo);
          }
          if (cacheKey != null) {
            this.neighborsCache[cacheKey] = neighbors;
          }
        }
        return neighbors;
      }

      // Get agents on neigboring patches.

      neighborAgents(options) {
        var agent, k, l, len, len1, neighbors, notAgent, patch, ref1, ref2;
        neighbors = new this.model.Set();
        notAgent = options.not;
        delete options.not;
        ref1 = this.neighbors(options);
        for (k = 0, len = ref1.length; k < len; k++) {
          patch = ref1[k];
          ref2 = patch.agents;
          for (l = 0, len1 = ref2.length; l < len1; l++) {
            agent = ref2[l];
            if (agent !== notAgent) {
              neighbors.push(agent);
            }
          }
        }
        return neighbors;
      }

      // Not to be used directly, will not cache.

      diamondNeighbors(range, meToo) {
        var column, counter, diamond, distanceColumn, distanceRow, k, len, neighbor, neighbors, row, span;
        neighbors = this.breed.patchRectangleNullPadded(this, range, range, true);
        diamond = new this.model.Set();
        counter = 0;
        row = 0;
        column = -1;
        span = range * 2 + 1;
        for (k = 0, len = neighbors.length; k < len; k++) {
          neighbor = neighbors[k];
          row = counter % span;
          if (row === 0) {
            column += 1;
          }
          distanceColumn = Math.abs(column - range);
          distanceRow = Math.abs(row - range);
          if (distanceRow + distanceColumn <= range && (meToo || distanceRow + distanceColumn !== 0)) {
            diamond.push(neighbor);
          }
          counter += 1;
        }
        diamond.remove(null);
        return diamond;
      }

      // Draw the patch and its text label if there is one.

      draw(context) {
        var position;
        context.fillStyle = this.color.rgbString();
        context.fillRect(this.position.x - .5, this.position.y - .5, 1, 1);
        if (this.label != null) {
          position = this.breed.patchXYtoPixelXY(this.position);
          return u.contextDrawText(context, this.label, position.x + this.labelOffset.x, position.y + this.labelOffset.y, this.labelColor); // REMIND: should be 2nd pass.
        }
      }

    };

    // Unique ID, set by BreedSet create() factory method.
    Patch.prototype.id = null;

    // The BreedSet this agent belongs to.
    Patch.prototype.breed = null;

    // Position on the patch grid, hash with patch coordinates {x: some
    // float, y: float}.
    Patch.prototype.position = null;

    // The color of the agent patch.
    Patch.prototype.color = u.color.black;

    // Whether or not to draw this agent.
    Patch.prototype.hidden = false;

    // Text for a label.
    Patch.prototype.label = null;

    // The color of the label.
    Patch.prototype.labelColor = u.color.black; // text color

    // The x, y offset of the label.
    Patch.prototype.labelOffset = {
      x: 0,
      y: 0
    };

    // Agents on this patch.
    Patch.prototype.agents = null;

    return Patch;

  }).call(this);

  ABM.Patches = (function() {
    // AgentBase is Free Software, available under GPL v3 or any later version.
    // Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
    // AgentBase (c) 2014, Wybo Wiersma.

      // Patches is a singleton 2D matrix of Patch instances, each patch
    // representing a 1x1 square in patch coordinates (via 2D coordinate
    // transformations).

    // All the instance variables are from ABM.world, set by Model.

    class Patches extends ABM.BreedSet {
      // Constructor: super creates the empty BreedSet instance and sets
      // the agentClass (breed) variable shared by all the Patches in
      // this set.

      // Patches are created from top-left to bottom-right.

      constructor() { // agentClass, name, mainSet
        var key, ref1, value;
        super(...arguments); // call super with all the args I was called with
        this.monochrome = false; // set to true to optimize patches all default color
        ref1 = this.model.world;
        for (key in ref1) {
          if (!hasProp.call(ref1, key)) continue;
          value = ref1[key];
          this[key] = value;
        }
      }

      // Setup patch world from world parameters.
      // Note that this is done as separate method so like other agentsets,
      // patches are started up empty and filled by "create" calls.

      create(position) { // TopLeft to BottomRight, exactly as canvas imagedata
        var k, l, ref1, ref2, ref3, ref4, x, y;
        if (position != null) {
          this.push(new this.agentClass(position));
        } else {
          for (y = k = ref1 = this.max.y, ref2 = this.min.y; k >= ref2; y = k += -1) {
            for (x = l = ref3 = this.min.x, ref4 = this.max.x; l <= ref4; x = l += 1) {
              this.create({
                x: x,
                y: y
              });
            }
          }
        }
        if (this.pixelsSet == null) {
          if (!this.model.isHeadless) { // setup off-page canvas for pixel ops
            this.setPixels();
          }
          this.pixelsSet = true;
        }
        return this;
      }

      // ### Patch grid coordinate system utilities:

        // Return patch at x, y float values according to topology.

      patch(point) {
        var coordinate, rounded;
        if (this.isCoordinate(point, this.min, this.max)) {
          coordinate = point;
        } else {
          coordinate = this.coordinate(point, this.min, this.max);
        }
        rounded = {
          x: Math.round(coordinate.x),
          y: Math.round(coordinate.y)
        };
        return this[this.patchIndex(rounded)];
      }

      // Return x, y float values to be between min/max patch values
      // using either clamp/wrap above according to isTorus topology.
      // returns a valid world coordinate (real, not int).

      coordinate(point, minPoint = this.minCoordinate, maxPoint = this.maxCoordinate) {
        if (this.isTorus) {
          return this.wrap(point, minPoint, maxPoint);
        } else {
          return this.clamp(point, minPoint, maxPoint);
        }
      }

      // Return x, y float values to be between min/max patch coordinate
      // values.

      clamp(point, minPoint = this.minCoordinate, maxPoint = this.maxCoordinate) {
        return {
          x: u.clamp(point.x, minPoint.x, maxPoint.x),
          y: u.clamp(point.y, minPoint.y, maxPoint.y)
        };
      }

      // Return x, y float values to be modulo min/max patch coordinate
      // values.

      wrap(point, minPoint = this.minCoordinate, maxPoint = this.maxCoordinate) {
        return {
          x: u.wrap(point.x, minPoint.x, maxPoint.x),
          y: u.wrap(point.y, minPoint.y, maxPoint.y)
        };
      }

      // Returns true if the points x, y float values are between min/max
      // patch values.

      isCoordinate(point, minPoint = this.minCoordinate, maxPoint = this.maxCoordinate) {
        var ref1, ref2;
        return (minPoint.x <= (ref1 = point.x) && ref1 <= maxPoint.x) && (minPoint.y <= (ref2 = point.y) && ref2 <= maxPoint.y);
      }

      // Return true if on world or torus, false if non-torus and
      // off-world. Because toruses wrap.

      isOnWorld(point) {
        return this.isTorus || this.isCoordinate(point);
      }

      // Return the patch id/index given integer x, y in patch coordinates.

      patchIndex(point) {
        return point.x - this.min.x + this.width * (this.max.y - point.y);
      }

      // Return a random valid float {x, y} point in patch space.

      randomPoint() {
        return {
          x: u.randomFloat(this.minCoordinate.x, this.maxCoordinate.x),
          y: u.randomFloat(this.minCoordinate.y, this.maxCoordinate.y)
        };
      }

      // ### Patch metrics

        // Convert patch measure to pixels.

      toBits(patch) {
        return patch * this.patchSize;
      }

      // Convert bit measure to patches.

      fromBits(bit) {
        return bit / this.patchSize;
      }

      // ### Patch utilities

        // Return an array of patches in a rectangle centered on the given
      // patch `patch`, dx, dy units to the right/left and up/down.
      // Exclude `patch` unless meToo is true, default false.

      // Will contain no duplicates if torus and larger than the world.

      patchRectangle(patch, dx, dy, meToo = false) {
        var rectangle;
        rectangle = this.patchRectangleNullPadded(patch, dx, dy, meToo);
        return rectangle.remove(null);
      }

      patchRectangleNullPadded(patch, dx, dy, meToo = false) {
        var k, l, nextPatch, rectangle, ref1, ref2, ref3, ref4, x, y;
        rectangle = new this.model.Set();
// by 1: perf: avoid bidir JS for loop
// REMIND: optimize if no wrapping, rectangle inside patch boundaries
        for (y = k = ref1 = patch.position.y - dy, ref2 = patch.position.y + dy; k <= ref2; y = k += 1) {
          for (x = l = ref3 = patch.position.x - dx, ref4 = patch.position.x + dx; l <= ref4; x = l += 1) {
            nextPatch = null;
            if (this.isTorus) {
              if (x < this.min.x) {
                x += this.width;
              }
              if (x > this.max.x) {
                x -= this.width;
              }
              if (y < this.min.y) {
                y += this.height;
              }
              if (y > this.max.y) {
                y -= this.height;
              }
              nextPatch = this.patch({
                x: x,
                y: y
              });
            } else if (x >= this.min.x && x <= this.max.x && y >= this.min.y && y <= this.max.y) {
              nextPatch = this.patch({
                x: x,
                y: y
              });
            }
            if (meToo || patch !== nextPatch) {
              rectangle.push(nextPatch);
            }
          }
        }
        if (this.isTorus && (dx * 2 + 1 > this.width || dy * 2 + 1 > this.height)) {
          rectangle.uniq(); // Remove duplicates if wider or higher than world
        }
        return rectangle;
      }

      // Draws, or "imports" an image URL into the drawing layer.
      // The image is scaled to fit the drawing layer.

      // This is an async load, see this
      // [new Image()](http://javascript.mfields.org/2011/creating-an-image-in-javascript/)
      // tutorial. We draw the image into the drawing layer as soon as the
      // onload callback executes.

      importDrawing(imageSrc, f) {
        return u.importImage(imageSrc, (image) => { // fat arrow, this context
          this.installDrawing(image);
          if (f != null) {
            return f();
          }
        });
      }

      // Direct install image into the given context, not async.

      installDrawing(image, context = this.model.contexts.drawing) {
        u.setIdentity(context);
        context.drawImage(image, 0, 0, context.canvas.width, context.canvas.height);
        return context.restore(); // restore patch transform
      }

      
        // Utility function for pixel manipulation. Given a patch, returns the
      // native canvas index i into the pixel data.

      // The top-left order simplifies finding pixels in data sets.

      pixelByteIndex(patch) {
        return 4 * patch.id; // Uint8
      }

      pixelWordIndex(patch) {
        return patch.id; // Uint32
      }

      
        // Convert pixel location (top/left offset i.e. mouse) to patch
      // coordinates (float).

      pixelXYtoPatchXY(x, y) {
        return [this.minCoordinate.x + (x / this.patchSize), this.maxCoordinate.y - (y / this.patchSize)];
      }

      // TODO refactor
      // Convert patch coordinates (float) to pixel location (top/left
      // offset i.e. mouse).

      patchXYtoPixelXY(x, y) {
        return [(x - this.minCoordinate.x) * this.patchSize, (this.maxCoordinate.y - y) * this.patchSize];
      }

      // Draw the patches via pixel manipulation rather than 2D drawRect.
      // See Mozilla pixel [manipulation article](http://goo.gl/Lxliq)

      drawScaledPixels(context) {
        // u.setIdentity context & context.restore() only needed if patchSize
        // not 1, pixel ops don't use transform but @patchSize > 1 uses
        // a drawimage
        if (this.patchSize !== 1) {
          u.setIdentity(context);
        }
        if (this.pixelsData32 != null) {
          this.drawScaledPixels32(context);
        } else {
          this.drawScaledPixels8(context);
        }
        if (this.patchSize !== 1) {
          return context.restore();
        }
      }

      // The 8-bit version for drawScaledPixels. Used for systems w/o typed
      // arrays.

      drawScaledPixels8(context) {
        var color, data, i, j, k, l, len, patch, ref1, transparency;
        data = this.pixelsData;
        ref1 = this;
        for (k = 0, len = ref1.length; k < len; k++) {
          patch = ref1[k];
          i = this.pixelByteIndex(patch);
          color = patch.color;
          if (color.length === 4) {
            transparency = color[3];
          } else {
            transparency = 255;
          }
          for (j = l = 0; l <= 2; j = ++l) {
            data[i + j] = color[j];
          }
          data[i + 3] = transparency;
        }
        this.pixelsContext.putImageData(this.pixelsImageData, 0, 0);
        if (this.patchSize === 1) {
          return;
        }
        return context.drawImage(this.pixelsContext.canvas, 0, 0, context.canvas.width, context.canvas.height);
      }

      // The 32-bit version of drawScaledPixels, with both little and big
      // endian hardware.

      drawScaledPixels32(context) {
        var color, data, i, k, len, patch, ref1, transparency;
        data = this.pixelsData32;
        ref1 = this;
        for (k = 0, len = ref1.length; k < len; k++) {
          patch = ref1[k];
          i = this.pixelWordIndex(patch);
          color = patch.color;
          if (color.length === 4) {
            transparency = color[3];
          } else {
            transparency = 255;
          }
          if (this.pixelsAreLittleEndian) {
            data[i] = (transparency << 24) | (color[2] << 16) | (color[1] << 8) | color[0];
          } else {
            data[i] = (color[0] << 24) | (color[1] << 16) | (color[2] << 8) | transparency;
          }
        }
        this.pixelsContext.putImageData(this.pixelsImageData, 0, 0);
        if (this.patchSize === 1) {
          return;
        }
        return context.drawImage(this.pixelsContext.canvas, 0, 0, context.canvas.width, context.canvas.height);
      }

      // Diffuse the value of patch variable `patch.variable` by
      // distributing `rate` percent of each patch's value of `variable` to
      // its neighbors. If a color `color` is given, scale the patch's
      // color to be `patch.variable` of `color`. If the patch has less
      // than 8 neighbors, return the extra to the patch.

      diffuse(variable, rate, color) {
        var dv, dv8, k, l, len, len1, len2, len3, m, neighbor, nn, p, patch, ref1, ref2, ref3, ref4;
        // zero temp variable if not yet set
        if (this[0]._diffuseNext == null) {
          ref1 = this;
          for (k = 0, len = ref1.length; k < len; k++) {
            patch = ref1[k];
            patch._diffuseNext = 0;
          }
        }
        ref2 = this;
        // pass 1: calculate contribution of all patches to themselves and neighbors
        for (l = 0, len1 = ref2.length; l < len1; l++) {
          patch = ref2[l];
          dv = patch[variable] * rate;
          dv8 = dv / 8;
          nn = patch.neighbors().length;
          patch._diffuseNext += patch[variable] - dv + (8 - nn) * dv8;
          ref3 = patch.neighbors();
          for (m = 0, len2 = ref3.length; m < len2; m++) {
            neighbor = ref3[m];
            neighbor._diffuseNext += dv8;
          }
        }
        ref4 = this;
        // pass 2: set new value for all patches, zero temp, modify color if c given
        for (p = 0, len3 = ref4.length; p < len3; p++) {
          patch = ref4[p];
          patch[variable] = patch._diffuseNext;
          patch._diffuseNext = 0;
          if (color) {
            patch.color = color.fraction(patch[variable]);
          }
        }
        return null; // avoid returning copy of @
      }

      
        // ### Drawing

        // Draw patches using scaled image of colors. Note anti-aliasing may
      // occur if browser does not support smoothing flags.

      usePixels(drawWithPixels = true) {
        var context;
        this.drawWithPixels = drawWithPixels;
        context = this.model.contexts.patches;
        return u.setContextSmoothing(context, !this.drawWithPixels);
      }

      // Setup pixels used for `drawScaledPixels` and `importColors`.

      setPixels() {
        if (this.patchSize === 1) {
          this.usePixels();
          this.pixelsContext = this.model.contexts.patches;
        } else {
          this.pixelsContext = u.createContext(this.width, this.height);
        }
        this.pixelsImageData = this.pixelsContext.getImageData(0, 0, this.width, this.height);
        this.pixelsData = this.pixelsImageData.data;
        if (this.pixelsData instanceof Uint8Array) { // Check for typed arrays
          this.pixelsData32 = new Uint32Array(this.pixelsData.buffer);
          return this.pixelsAreLittleEndian = u.isLittleEndian();
        }
      }

      // Draw patches. Three cases:

      // * Pixels: use pixel manipulation rather than canvas draws
      // * Monochrome: just fill canvas w/ patch default
      // * Otherwise: just draw each patch individually

      draw(context) {
        if (this.monochrome) {
          return u.fillContext(context, this.agentClass.prototype.color);
        } else if (this.drawWithPixels) {
          return this.drawScaledPixels(context);
        } else {
          return super.draw(context);
        }
      }

    };

    // The model this object belongs to. Set by Model.
    Patches.prototype.model = null;

    // Pixel height & width of each patch. From Model world.
    Patches.prototype.patchSize = null;

    // True if coordinate system wraps around at edges. From Model world.
    Patches.prototype.isTorus = null;

    // .x & .y, minimum patch coordinate, integer. From Model world.
    Patches.prototype.min = null;

    // .x & .y, maximum patch coordinate, integer. From Model world.
    Patches.prototype.max = null;

    // Width of grid in patches, integer. From Model world.
    Patches.prototype.width = null;

    // Height of grid in patches, integer. From Model world.
    Patches.prototype.height = null;

    // Width of grid in pixels, integer. From Model world.
    Patches.prototype.pxWidth = null;

    // Height of grid in pixels, integer. From Model world.
    Patches.prototype.pxHeight = null;

    // .x & .y, maximum float coordinate (calculated). From Model world.
    Patches.prototype.minCoordinate = null;

    // .x & .y, maximum float coordinate (calculated). From Model world.
    Patches.prototype.maxCoordinate = null;

    return Patches;

  }).call(this);

}).call(this);
