import { DataTypes, Model } from "sequelize";
import database from "../config/database";

class Refresh_Token extends Model {
  declare id: string;
  declare userId: string;
  declare hashedToken: string;
  declare expiresAt: Date;
}

Refresh_Token.init({
    id: {
      autoIncrement: true,
      autoIncrementIdentity: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'user',
        key: 'id'
      }
    },
    hashedToken: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: "SHA-256 hash (hex) of the signed JWT — never the raw token, so a DB"
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false
    }
  },
  {
    sequelize: database,
    modelName: "Refresh_Token",
    tableName: "refresh_token",
    timestamps: true,
  },
);

export default Refresh_Token;
