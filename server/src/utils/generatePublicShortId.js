import crypto from 'crypto';

const generatePublicShortId = () => {
  const characters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

  let result = '';

  for (let i = 0; i < 6; i++) {
    result += characters[
      crypto.randomInt(0, characters.length)
    ];
  }

  return result;
};

export default generatePublicShortId;