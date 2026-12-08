# AgentBase is Free Software, available under GPL v3 or any later version.
# Original AgentScript code @ 2013, 2014 Owen Densmore and RedfishGroup LLC.
# AgentBase (c) 2014, Wybo Wiersma.

# Shim for `Array.indexOf` if not implemented.
#
# Use [es5-shim](https://github.com/kriskowal/es5-shim) if additional
# shims are needed.
#
Array::indexOf or= (given) ->
  for object, i in @
    return i if object is given
  -1
  # TODO look into more.

# Keeps a copy of the original sort method for use within our
# redifinition.
#
Array::_sort = Array::sort

# The built-in push. Inside the class below, Array refers to the class
# itself (CoffeeScript names it after the last part of ABM.Array).
#
arrayPush = Array::push

# An array, with some helper methods added in from ABM.util.array.
#
# It is a subclass of `Array` and is the base class for `ABM.Set`.
#
# Note: subclassing `Array` can be dangerous but thus far we've
# resolved all related problems. See Trevor Burnham's
# [comments](http://goo.gl/Lca8g)
#
# for codo doc generator
# @include ABM.util.array
class ABM.Array extends Array
  # ### Static members

  # A static wrapper function converting an array into an `ABM.Array`.
  #
  # It gains access to all the methods below. Ex:
  #
  #     array = [1, 2, 3]
  #     ABM.Array.from(array)
  #     randomNr = array.random()
  #
  @from: (array, arrayType = ABM.Array) ->
    array.__proto__ = arrayType.prototype ? arrayType.constructor.prototype
    array

  # Constructs the ABM.Array, containing the given elements. Note that,
  # unlike Array, a single number is an element, not a length.
  #
  constructor: (options...) ->
    super()
    arrayPush.apply @, options

# Array methods that create a new array (map, filter, slice, splice)
# return a plain Array, as they did before ABM.Array was a real
# subclass. With the default they would call the constructor above with
# a length, which it would take as an element.
#
Object.defineProperty ABM.Array, Symbol.species, get: -> Array

# ### Extending

# All methods are added by this call.
#
ABM.util.array.extender.extendArray('ABM.Array')
