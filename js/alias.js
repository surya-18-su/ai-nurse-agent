// Generate a random anonymous alias
function generateAlias() {
    const adjectives = ["Silver", "Gold", "Crimson", "Blue", "Dark", "Storm", "Iron", "Ghost", "Neon", "Shadow", "Crystal", "Silent"];
    const animals = ["Owl", "Fox", "Wolf", "Eagle", "Falcon", "Bear", "Tiger", "Hawk", "Raven", "Lion", "Panther", "Viper"];

    const randomAdjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const randomAnimal = animals[Math.floor(Math.random() * animals.length)];
    const number = Math.floor(Math.random() * 99) + 1;

    return `${randomAdjective}${randomAnimal}_${number}`;
}
