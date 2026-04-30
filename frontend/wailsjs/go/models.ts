export namespace main {
	
	export class Commit {
	    hash: string;
	    shortHash: string;
	    parents: string[];
	    subject: string;
	    author: string;
	    date: string;
	    refNames: string[];
	
	    static createFrom(source: any = {}) {
	        return new Commit(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.hash = source["hash"];
	        this.shortHash = source["shortHash"];
	        this.parents = source["parents"];
	        this.subject = source["subject"];
	        this.author = source["author"];
	        this.date = source["date"];
	        this.refNames = source["refNames"];
	    }
	}

}

