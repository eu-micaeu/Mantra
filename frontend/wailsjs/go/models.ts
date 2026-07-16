export namespace config {
	
	export class Config {
	    gemini_key: string;
	    ollama_host: string;
	    theme: string;
	    font_size: number;
	    mongo_uri: string;
	
	    static createFrom(source: any = {}) {
	        return new Config(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.gemini_key = source["gemini_key"];
	        this.ollama_host = source["ollama_host"];
	        this.theme = source["theme"];
	        this.font_size = source["font_size"];
	        this.mongo_uri = source["mongo_uri"];
	    }
	}

}

export namespace db {
	
	export class User {
	    id: number[];
	    username: string;
	    email: string;
	    xp: number;
	    // Go type: time
	    created_at: any;
	
	    static createFrom(source: any = {}) {
	        return new User(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.username = source["username"];
	        this.email = source["email"];
	        this.xp = source["xp"];
	        this.created_at = this.convertValues(source["created_at"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class UserSummary {
	    username: string;
	    xp: number;
	
	    static createFrom(source: any = {}) {
	        return new UserSummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.username = source["username"];
	        this.xp = source["xp"];
	    }
	}

}

