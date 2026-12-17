const { ObjectId } = require('mongodb');

function valuesEqual(a, b) {
  if (a instanceof ObjectId && b instanceof ObjectId) {
    return a.equals(b);
  }
  if (a instanceof ObjectId && typeof b === 'string') {
    return a.toString() === b;
  }
  if (typeof a === 'string' && b instanceof ObjectId) {
    return a === b.toString();
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  return a === b;
}

function matchesCondition(docValue, cond) {
  if (cond instanceof RegExp) {
    return typeof docValue === 'string' && cond.test(docValue);
  }
  if (cond && typeof cond === 'object' && !(cond instanceof ObjectId) && !(cond instanceof Date)) {
    for (const [op, target] of Object.entries(cond)) {
      if (op === '$ne' && valuesEqual(docValue, target)) return false;
      if (op === '$in' && !target.some((item) => valuesEqual(docValue, item))) return false;
      if (op === '$gt' && !(docValue > target)) return false;
      if (op === '$gte' && !(docValue >= target)) return false;
      if (op === '$lt' && !(docValue < target)) return false;
      if (op === '$lte' && !(docValue <= target)) return false;
    }
    return true;
  }
  return valuesEqual(docValue, cond);
}

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or') {
      if (!cond.some((subFilter) => matchesFilter(doc, subFilter))) {
        return false;
      }
      continue;
    }
    if (key === '$and') {
      if (!cond.every((subFilter) => matchesFilter(doc, subFilter))) {
        return false;
      }
      continue;
    }
    if (!matchesCondition(doc[key], cond)) {
      return false;
    }
  }
  return true;
}

function applyProjection(doc, projection) {
  if (!projection) return { ...doc };
  const copy = { ...doc };
  const entries = Object.entries(projection);
  const isExclusion = entries.some(([, v]) => v === 0);
  if (isExclusion) {
    for (const [k, v] of entries) {
      if (v === 0) delete copy[k];
    }
    return copy;
  }
  const projected = { _id: copy._id };
  for (const [k, v] of entries) {
    if (v === 1 && copy[k] !== undefined) projected[k] = copy[k];
  }
  return projected;
}

class MockCursor {
  constructor(docs, projection) {
    this.docs = docs;
    this.projection = projection;
    this.sortSpec = null;
  }

  sort(spec) {
    this.sortSpec = spec;
    return this;
  }

  async toArray() {
    let result = this.docs.map((d) => applyProjection(d, this.projection));
    if (this.sortSpec) {
      const [[field, dir]] = Object.entries(this.sortSpec);
      result.sort((a, b) => {
        if (a[field] < b[field]) return -1 * dir;
        if (a[field] > b[field]) return 1 * dir;
        return 0;
      });
    }
    return result;
  }
}

class MockCollection {
  constructor() {
    this.docs = [];
  }

  find(filter = {}, options = {}) {
    const matched = this.docs.filter((doc) => matchesFilter(doc, filter));
    return new MockCursor(matched, options.projection);
  }

  async findOne(filter = {}, options = {}) {
    const found = this.docs.find((doc) => matchesFilter(doc, filter));
    return found ? applyProjection(found, options.projection) : null;
  }

  async insertOne(doc) {
    const _id = doc._id || new ObjectId();
    const stored = { _id, ...doc };
    this.docs.push(stored);
    return { acknowledged: true, insertedId: _id };
  }

  async updateOne(filter, update) {
    const index = this.docs.findIndex((doc) => matchesFilter(doc, filter));
    if (index === -1) {
      return { matchedCount: 0, modifiedCount: 0 };
    }
    if (update.$set) {
      this.docs[index] = { ...this.docs[index], ...update.$set };
    }
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        this.docs[index][k] = (this.docs[index][k] || 0) + v;
      }
    }
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async deleteOne(filter) {
    const index = this.docs.findIndex((doc) => matchesFilter(doc, filter));
    if (index === -1) {
      return { deletedCount: 0 };
    }
    this.docs.splice(index, 1);
    return { deletedCount: 1 };
  }

  async deleteMany(filter) {
    const before = this.docs.length;
    this.docs = this.docs.filter((doc) => !matchesFilter(doc, filter));
    return { deletedCount: before - this.docs.length };
  }

  async countDocuments(filter = {}) {
    return this.docs.filter((doc) => matchesFilter(doc, filter)).length;
  }
}

function createMockDb() {
  const collections = new Map();
  return {
    collection(name) {
      if (!collections.has(name)) {
        collections.set(name, new MockCollection());
      }
      return collections.get(name);
    },
    reset() {
      collections.clear();
    },
  };
}

module.exports = {
  createMockDb,
};
